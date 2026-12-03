import json
import logging
import math
import os
import re
import threading
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="Raksha Connect API", version="1.0.0")
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

origins = os.getenv("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

HELPLINES = [
    {"id": "112", "name": "Emergency Response", "number": "112", "category": "emergency"},
    {"id": "108", "name": "Ambulance", "number": "108", "category": "medical"},
    {"id": "1098", "name": "Child Helpline", "number": "1098", "category": "child_safety"},
    {"id": "1930", "name": "Cyber Fraud Helpline", "number": "1930", "category": "cyber"},
]

DEFAULT_OVERPASS_URLS = [
    "https://overpass.openstreetmap.fr/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
OVERPASS_URLS = [
    endpoint.strip()
    for endpoint in os.getenv("OVERPASS_URLS", "").split(",")
    if endpoint.strip()
] or DEFAULT_OVERPASS_URLS
PHOTON_URL = os.getenv("PHOTON_URL", "https://photon.komoot.io/api/")
NOMINATIM_URL = os.getenv("NOMINATIM_URL", "https://nominatim.openstreetmap.org/search")
USER_AGENT = f"RakshaConnect/1.0 ({os.getenv('NOMINATIM_CONTACT', 'contact not configured')})"
CACHE_TTL_SECONDS = 15 * 60
GEOCODE_CACHE_TTL_SECONDS = 60 * 60
MAX_CACHE_ENTRIES = 500

_cache = {}
_cache_lock = threading.Lock()
_provider_lock = threading.Lock()
_last_provider_request = 0.0
logger = logging.getLogger(__name__)


class MapProviderError(Exception):
    pass


def _bounded_text(value, max_length):
    return value.strip()[:max_length] if isinstance(value, str) else ""


def _cache_get(key):
    now = time.monotonic()
    with _cache_lock:
        entry = _cache.get(key)
        if not entry or entry[0] <= now:
            _cache.pop(key, None)
            return None
        return entry[1]


def _cache_set(key, value, ttl_seconds):
    with _cache_lock:
        _cache[key] = (time.monotonic() + ttl_seconds, value)
        expired = [cache_key for cache_key, entry in _cache.items() if entry[0] <= time.monotonic()]
        for cache_key in expired:
            _cache.pop(cache_key, None)
        while len(_cache) > MAX_CACHE_ENTRIES:
            _cache.pop(next(iter(_cache)))


def _provider_json(url, data=None):
    global _last_provider_request
    headers = {
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
    }
    if data is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8"
    request = Request(url, data=data, headers=headers)
    with _provider_lock:
        delay = 1.1 - (time.monotonic() - _last_provider_request)
        if delay > 0:
            time.sleep(delay)
        _last_provider_request = time.monotonic()
        try:
            with urlopen(request, timeout=12) as response:
                content_type = response.headers.get("Content-Type", "")
                if "json" not in content_type.lower():
                    raise MapProviderError("The map provider returned an invalid response.")
                return json.loads(response.read().decode("utf-8"))
        except HTTPError as error:
            if error.code in (403, 429, 629):
                raise MapProviderError("The map provider is temporarily limiting requests. Please try again later.") from error
            raise MapProviderError(f"The map provider is temporarily unavailable (HTTP {error.code}).") from error
        except (URLError, TimeoutError) as error:
            raise MapProviderError("The map provider is temporarily unavailable. Please try again later.") from error
        except (json.JSONDecodeError, UnicodeDecodeError) as error:
            raise MapProviderError("The map provider returned invalid data.") from error


def _distance_km(start, end):
    radians = math.radians
    lat_delta = radians(end["lat"] - start["lat"])
    lon_delta = radians(end["lon"] - start["lon"])
    arc = (
        math.sin(lat_delta / 2) ** 2
        + math.cos(radians(start["lat"]))
        * math.cos(radians(end["lat"]))
        * math.sin(lon_delta / 2) ** 2
    )
    return 6371 * 2 * math.atan2(math.sqrt(arc), math.sqrt(1 - arc))


def _is_police_station(name):
    station_name = re.search(
        r"\b(?:police station|police post|police chowki|police outpost|police thana|thana|kotwali|p\.?s\.?)\b|थाना|चौकी|कोतवाली",
        name,
        re.IGNORECASE,
    )
    excluded = re.search(
        r"\b(?:transit camp|headquarters|residential complex|assistance booth|control room)\b",
        name,
        re.IGNORECASE,
    )
    return bool(station_name) and not excluded


def _overpass_query(location, radius_meters, kind):
    statements = []
    if kind == "hospital":
        tags = (("amenity", "hospital"), ("healthcare", "hospital"))
    else:
        tags = (("amenity", "police"),)
    for tag, value in tags:
        for element_type in ("node", "way", "relation"):
            statements.append(
                f'{element_type}["{tag}"="{value}"]'
                f'(around:{radius_meters},{location["lat"]},{location["lon"]});'
            )
    return f'[out:json][timeout:20];({"".join(statements)});out center tags;'


def _map_overpass_place(element, location, kind):
    tags = element.get("tags") or {}
    coordinates = element.get("center") or element
    try:
        latitude = float(coordinates["lat"])
        longitude = float(coordinates["lon"])
    except (KeyError, TypeError, ValueError):
        return None
    if not math.isfinite(latitude) or not math.isfinite(longitude):
        return None

    address = tags.get("addr:full") or ", ".join(
        part
        for part in (
            tags.get("addr:street"),
            tags.get("addr:suburb"),
            tags.get("addr:city") or tags.get("addr:town") or tags.get("addr:village"),
        )
        if part
    )
    distance = _distance_km(location, {"lat": latitude, "lon": longitude})
    element_type = element.get("type", "")
    element_id = element.get("id", "")
    return {
        "id": f"{element_type}/{element_id}",
        "name": _bounded_text(tags.get("name", ""), 180),
        "address": _bounded_text(address, 300) or "Address not listed",
        "phone": _bounded_text(
            tags.get("contact:phone")
            or tags.get("phone")
            or tags.get("contact:mobile")
            or tags.get("mobile")
            or "",
            60,
        ),
        "lat": latitude,
        "lon": longitude,
        "distanceKm": distance,
        "kind": kind,
        "sourceUrl": f"https://www.openstreetmap.org/{element_type}/{element_id}",
    }


def _fetch_nearby(location, radius_meters, kind):
    cache_key = f"places:{kind}:{radius_meters}:{location['lat']:.4f}:{location['lon']:.4f}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    query = urlencode({"data": _overpass_query(location, radius_meters, kind)}).encode("utf-8")
    last_error = None
    for endpoint in OVERPASS_URLS:
        try:
            payload = _provider_json(endpoint, data=query)
            elements = payload.get("elements") if isinstance(payload, dict) else None
            if not isinstance(elements, list):
                raise MapProviderError("The map provider returned invalid nearby-place data.")

            places = {}
            for element in elements:
                place = _map_overpass_place(element, location, kind)
                if not place or place["distanceKm"] > radius_meters / 1000:
                    continue
                if not place["name"] or (kind == "police" and not _is_police_station(place["name"])):
                    continue
                places[place["id"]] = place
            result = sorted(places.values(), key=lambda place: place["distanceKm"])
            _cache_set(cache_key, result, CACHE_TTL_SECONDS)
            return result
        except MapProviderError as error:
            last_error = error
            logger.warning("Overpass endpoint unavailable; trying next endpoint: %s", error)

    raise last_error or MapProviderError("Nearby places are temporarily unavailable.")


def _search_photon(query):
    url = f"{PHOTON_URL}?{urlencode({'q': query, 'limit': 5, 'lang': 'en'})}"
    payload = _provider_json(url)
    features = payload.get("features") if isinstance(payload, dict) else None
    if not isinstance(features, list):
        raise MapProviderError("The place-search service returned invalid data.")

    results = []
    for feature in features:
        geometry = feature.get("geometry") or {}
        coordinates = geometry.get("coordinates")
        if not isinstance(coordinates, list) or len(coordinates) < 2:
            continue
        properties = feature.get("properties") or {}
        country_code = str(properties.get("countrycode") or "").lower()
        if country_code and country_code != "in":
            continue
        try:
            longitude, latitude = float(coordinates[0]), float(coordinates[1])
        except (TypeError, ValueError):
            continue
        if not math.isfinite(latitude) or not math.isfinite(longitude):
            continue
        display_name = ", ".join(
            str(part)
            for part in (
                properties.get("name"),
                properties.get("street"),
                properties.get("city") or properties.get("town") or properties.get("village"),
                properties.get("state"),
                properties.get("postcode"),
                properties.get("country"),
            )
            if part
        )
        results.append(
            {
                "lat": latitude,
                "lon": longitude,
                "displayName": _bounded_text(display_name, 300),
                "address": {
                    "neighbourhood": properties.get("district"),
                    "city": properties.get("city") or properties.get("town") or properties.get("village"),
                    "state": properties.get("state"),
                    "postcode": properties.get("postcode"),
                },
            }
        )
        if results:
            break
    return results


def _search_nominatim(query):
    params = urlencode(
        {
            "q": query,
            "format": "jsonv2",
            "addressdetails": "1",
            "countrycodes": "in",
            "limit": "1",
        }
    )
    payload = _provider_json(f"{NOMINATIM_URL}?{params}")
    if not isinstance(payload, list):
        raise MapProviderError("The backup place-search service returned invalid data.")
    return [
        {
            "lat": float(result["lat"]),
            "lon": float(result["lon"]),
            "displayName": _bounded_text(result.get("display_name", ""), 300),
            "address": result.get("address") or {},
        }
        for result in payload[:1]
    ]


def _search_area(query):
    cache_key = f"geocode:{query.lower()}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    try:
        results = _search_photon(query)
        if results:
            _cache_set(cache_key, results, GEOCODE_CACHE_TTL_SECONDS)
            return results
    except MapProviderError as error:
        logger.warning("Photon unavailable; trying Nominatim: %s", error)

    results = _search_nominatim(query)
    _cache_set(cache_key, results, GEOCODE_CACHE_TTL_SECONDS)
    return results


@app.get("/")
def root():
    index_file = FRONTEND_DIST / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {"name": "Raksha Connect", "status": "running"}


@app.get("/api/health")
def health():
    return {"ok": True, "service": "Raksha Connect API"}


@app.get("/api/helplines")
def helplines():
    return {"items": HELPLINES}


@app.get("/api/geocode")
def geocode(q: str):
    query = _bounded_text(q, 120)
    if len(query) < 2:
        raise HTTPException(status_code=400, detail="Enter at least two characters to search for a place.")
    try:
        return {"results": _search_area(query)}
    except MapProviderError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/places")
def nearby_places(lat: str, lon: str, radius: str = "5000", kind: str = "hospital"):
    try:
        latitude = float(lat)
        longitude = float(lon)
    except ValueError as error:
        raise HTTPException(status_code=400, detail="Valid latitude and longitude are required.") from error
    if not math.isfinite(latitude) or not -90 <= latitude <= 90:
        raise HTTPException(status_code=400, detail="Valid latitude and longitude are required.")
    if not math.isfinite(longitude) or not -180 <= longitude <= 180:
        raise HTTPException(status_code=400, detail="Valid latitude and longitude are required.")
    if radius not in ("2000", "5000", "10000"):
        raise HTTPException(status_code=400, detail="Radius must be 2000, 5000, or 10000 meters.")
    if kind not in ("hospital", "police"):
        raise HTTPException(status_code=400, detail="Kind must be hospital or police.")

    try:
        places = _fetch_nearby(
            {"lat": latitude, "lon": longitude},
            int(radius),
            kind,
        )
    except MapProviderError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    return {"places": places, "source": "OpenStreetMap contributors"}


if FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
