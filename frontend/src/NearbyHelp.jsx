import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Hospital, LocateFixed, MapPin, Phone, Search, Shield } from 'lucide-react';

const copy = {
  en: {
    kicker: 'LOCATION-BASED SEARCH',
    title: 'Help near you',
    description: 'Find nearby hospitals and police stations. We ask permission before using your location.',
    useLocation: 'Use my location',
    or: 'OR',
    placePlaceholder: 'City, area, or PIN code',
    search: 'Search',
    chooseLocation: 'Choose a location',
    locationNotStored: 'Your precise location is not stored',
    radius: 'Radius',
    hospitals: 'Hospitals',
    police: 'Police stations',
    viewMap: 'View map',
    emptyTitle: 'Help may be closer than you think',
    emptyText: 'Allow location access or search for an area to get started.',
    searchingLocation: 'Getting your location…',
    waitingPermission: 'Your browser will ask for permission',
    searchingArea: 'Searching for this area…',
    areaSent: 'The search is sent to OpenStreetMap',
    searching: 'Searching nearby places…',
    loadingText: 'Nearby places are being requested from OpenStreetMap. This may take a few seconds.',
    noResults: 'No listed {kind} found within this radius.',
    noResultsHint: 'Try a wider search radius. Results may be incomplete—in an emergency, call 112.',
    unnamedHospital: 'Unnamed hospital',
    unnamedPolice: 'Police station',
    addressMissing: 'Address not listed',
    call: 'Call',
    directions: 'Directions',
    locationError: 'Could not use your location.',
    denied: 'Location permission was denied. Allow it in your browser settings or search for an area.',
    unavailable: 'Your location could not be determined. Turn on GPS or search for an area.',
    timeout: 'Getting your location took too long. Try again or search for an area.',
    unsupported: 'This browser does not support location access. Search for an area instead.',
    searchError: 'Area search could not be completed.',
    notFound: 'Area not found.',
    notFoundHint: 'Check the name or PIN code. You do not need to enter a full address.',
    invalidQuery: 'Enter at least two characters to search.',
    errorHint: 'Check your internet connection, try again shortly, or call 112 directly.',
    disclaimer: 'Place information comes from OpenStreetMap contributors. Your search location is sent to map providers; this website does not store it, and phone numbers may be missing. In an emergency, call',
  },
  hi: {
    kicker: 'स्थान के आधार पर खोजें',
    title: 'आपके आस-पास सहायता',
    description: 'पास के अस्पताल और पुलिस स्टेशन खोजें। लोकेशन इस्तेमाल करने से पहले अनुमति माँगी जाएगी।',
    useLocation: 'मेरी लोकेशन इस्तेमाल करें',
    or: 'या',
    placePlaceholder: 'शहर, इलाका या पिन कोड',
    search: 'खोजें',
    chooseLocation: 'लोकेशन चुनें',
    locationNotStored: 'आपकी सटीक लोकेशन सहेजी नहीं जाती',
    radius: 'दायरा',
    hospitals: 'अस्पताल',
    police: 'पुलिस स्टेशन',
    viewMap: 'मैप देखें',
    emptyTitle: 'मदद आपके पास हो सकती है',
    emptyText: 'शुरू करने के लिए लोकेशन की अनुमति दें या किसी इलाके को खोजें।',
    searchingLocation: 'आपकी लोकेशन प्राप्त हो रही है…',
    waitingPermission: 'ब्राउज़र अनुमति माँगेगा',
    searchingArea: 'इलाका खोजा जा रहा है…',
    areaSent: 'खोज OpenStreetMap को भेजी जाती है',
    searching: 'आस-पास की जगहें खोजी जा रही हैं…',
    loadingText: 'OpenStreetMap से जानकारी माँगी जा रही है। इसमें कुछ सेकंड लग सकते हैं।',
    noResults: 'इस दायरे में कोई {kind} सूचीबद्ध नहीं मिला।',
    noResultsHint: 'खोज का दायरा बढ़ाएँ। जानकारी अधूरी हो सकती है—आपातकाल में 112 पर कॉल करें।',
    unnamedHospital: 'अज्ञात अस्पताल',
    unnamedPolice: 'पुलिस स्टेशन',
    addressMissing: 'पता उपलब्ध नहीं',
    call: 'कॉल करें',
    directions: 'रास्ता देखें',
    locationError: 'लोकेशन इस्तेमाल नहीं हो सकी।',
    denied: 'लोकेशन की अनुमति नहीं मिली। ब्राउज़र सेटिंग बदलें या किसी इलाके को खोजें।',
    unavailable: 'लोकेशन नहीं मिली। GPS चालू करें या किसी इलाके को खोजें।',
    timeout: 'लोकेशन प्राप्त करने में अधिक समय लगा। फिर कोशिश करें या इलाका खोजें।',
    unsupported: 'यह ब्राउज़र लोकेशन सुविधा का समर्थन नहीं करता। इसके बजाय इलाका खोजें।',
    searchError: 'इलाके की खोज पूरी नहीं हो सकी।',
    notFound: 'इलाका नहीं मिला।',
    notFoundHint: 'नाम या पिन कोड जाँचें। पूरा पता देना आवश्यक नहीं है।',
    invalidQuery: 'खोजने के लिए कम-से-कम दो अक्षर लिखें।',
    errorHint: 'इंटरनेट जाँचें, थोड़ी देर बाद फिर कोशिश करें या सीधे 112 पर कॉल करें।',
    disclaimer: 'जगहों की जानकारी OpenStreetMap योगदानकर्ताओं से आती है। खोज की लोकेशन मैप सेवा को भेजी जाती है; यह वेबसाइट उसे सहेजती नहीं है और फोन नंबर उपलब्ध न भी हों। आपातकाल में कॉल करें',
  },
  mr: {
    kicker: 'स्थानावर आधारित शोध',
    title: 'तुमच्या जवळची मदत',
    description: 'जवळची रुग्णालये आणि पोलीस ठाणी शोधा. स्थान वापरण्यापूर्वी परवानगी मागितली जाईल.',
    useLocation: 'माझे स्थान वापरा',
    or: 'किंवा',
    placePlaceholder: 'शहर, परिसर किंवा पिन कोड',
    search: 'शोधा',
    chooseLocation: 'स्थान निवडा',
    locationNotStored: 'तुमचे अचूक स्थान साठवले जात नाही',
    radius: 'त्रिज्या',
    hospitals: 'रुग्णालये',
    police: 'पोलीस ठाणी',
    viewMap: 'नकाशा पहा',
    emptyTitle: 'मदत तुमच्या जवळ असू शकते',
    emptyText: 'सुरू करण्यासाठी स्थानाची परवानगी द्या किंवा परिसर शोधा.',
    searchingLocation: 'तुमचे स्थान मिळवत आहे…',
    waitingPermission: 'ब्राउझर परवानगी मागेल',
    searchingArea: 'परिसर शोधत आहे…',
    areaSent: 'शोध OpenStreetMap कडे पाठवला जातो',
    searching: 'जवळची ठिकाणे शोधत आहे…',
    loadingText: 'OpenStreetMap कडून माहिती मागवत आहे. यासाठी काही सेकंद लागू शकतात.',
    noResults: 'या त्रिज्येत कोणतेही {kind} आढळले नाही.',
    noResultsHint: 'मोठी त्रिज्या निवडा. माहिती अपूर्ण असू शकते—आपत्कालीन परिस्थितीत 112 वर कॉल करा.',
    unnamedHospital: 'नाव नसलेले रुग्णालय',
    unnamedPolice: 'पोलीस ठाणे',
    addressMissing: 'पत्ता उपलब्ध नाही',
    call: 'कॉल करा',
    directions: 'मार्ग पहा',
    locationError: 'स्थान वापरता आले नाही.',
    denied: 'स्थानाची परवानगी नाकारली. ब्राउझर सेटिंग तपासा किंवा परिसर शोधा.',
    unavailable: 'स्थान मिळू शकले नाही. GPS सुरू करा किंवा परिसर शोधा.',
    timeout: 'स्थान मिळवण्यास जास्त वेळ लागला. पुन्हा प्रयत्न करा किंवा परिसर शोधा.',
    unsupported: 'या ब्राउझरमध्ये स्थान सुविधा उपलब्ध नाही. त्याऐवजी परिसर शोधा.',
    searchError: 'परिसराचा शोध पूर्ण होऊ शकला नाही.',
    notFound: 'परिसर सापडला नाही.',
    notFoundHint: 'नाव किंवा पिन कोड तपासा. संपूर्ण पत्ता आवश्यक नाही.',
    invalidQuery: 'शोधण्यासाठी किमान दोन अक्षरे टाका.',
    errorHint: 'इंटरनेट तपासा, थोड्या वेळाने पुन्हा प्रयत्न करा किंवा थेट 112 वर कॉल करा.',
    disclaimer: 'ठिकाणांची माहिती OpenStreetMap योगदानकर्त्यांकडून येते. शोधाचे स्थान नकाशा सेवेकडे पाठवले जाते; ही वेबसाइट ते साठवत नाही आणि फोन क्रमांक उपलब्ध नसू शकतात. आपत्कालीन परिस्थितीत कॉल करा',
  },
};

async function getJson(url) {
  const response = await fetch(url);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || payload.detail || 'The map service is temporarily unavailable.');
  }
  return payload;
}

function phoneHref(phone) {
  const firstNumber = String(phone).split(/[;,/]/, 1)[0].trim().replace(/[^\d+]/g, '');
  return /^\+?\d{5,20}$/.test(firstNumber) ? `tel:${firstNumber}` : '';
}

export default function NearbyHelp({ lang }) {
  const t = copy[lang] || copy.en;
  const [query, setQuery] = useState('');
  const [radius, setRadius] = useState('5000');
  const [kind, setKind] = useState('hospital');
  const [location, setLocation] = useState(null);
  const [locationLabel, setLocationLabel] = useState(t.chooseLocation);
  const [locationSubtitle, setLocationSubtitle] = useState(t.locationNotStored);
  const [places, setPlaces] = useState({ hospital: [], police: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const sequence = useRef(0);

  useEffect(() => {
    if (!location) {
      setLocationLabel(t.chooseLocation);
      setLocationSubtitle(t.locationNotStored);
    }
  }, [lang, location, t.chooseLocation, t.locationNotStored]);

  const findNearby = async (coordinates, label, subtitle, selectedRadius = radius) => {
    const requestId = ++sequence.current;
    setLocation(coordinates);
    setLocationLabel(label);
    setLocationSubtitle(subtitle);
    setPlaces({ hospital: [], police: [] });
    setError('');
    setLoading(true);

    try {
      for (const placeKind of ['hospital', 'police']) {
        const params = new URLSearchParams({
          lat: String(coordinates.lat),
          lon: String(coordinates.lon),
          radius: selectedRadius,
          kind: placeKind,
        });
        const payload = await getJson(`/api/places?${params}`);
        if (!Array.isArray(payload.places)) throw new Error('The places response was invalid.');
        if (sequence.current === requestId) setPlaces((current) => ({ ...current, [placeKind]: payload.places }));
      }
    } catch (requestError) {
      if (sequence.current === requestId) setError(requestError.message);
    } finally {
      if (sequence.current === requestId) setLoading(false);
    }
  };

  const locateUser = () => {
    if (!navigator.geolocation) {
      setError(t.unsupported);
      return;
    }
    const requestId = ++sequence.current;
    setError('');
    setLoading(true);
    setLocationLabel(t.searchingLocation);
    setLocationSubtitle(t.waitingPermission);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (sequence.current === requestId) {
          findNearby(
            { lat: coords.latitude, lon: coords.longitude },
            lang === 'hi' ? 'आपकी वर्तमान लोकेशन' : lang === 'mr' ? 'तुमचे सध्याचे स्थान' : 'Your current location',
            t.locationNotStored,
          );
        }
      },
      (locationError) => {
        if (sequence.current !== requestId) return;
        const messages = { 1: t.denied, 2: t.unavailable, 3: t.timeout };
        setError(messages[locationError.code] || t.unavailable);
        setLoading(false);
        setLocationLabel(t.chooseLocation);
        setLocationSubtitle(t.locationNotStored);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const searchArea = async (event) => {
    event.preventDefault();
    const placeQuery = query.trim();
    if (placeQuery.length < 2) {
      setError(t.invalidQuery);
      return;
    }
    const requestId = ++sequence.current;
    setError('');
    setLoading(true);
    setLocationLabel(t.searchingArea);
    setLocationSubtitle(t.areaSent);
    try {
      const payload = await getJson(`/api/geocode?${new URLSearchParams({ q: placeQuery })}`);
      const result = payload.results?.[0];
      if (!result) {
        setError(t.notFoundHint);
        setLocationLabel(t.chooseLocation);
        setLocationSubtitle(t.locationNotStored);
        return;
      }
      const coordinates = { lat: Number(result.lat), lon: Number(result.lon) };
      if (!Number.isFinite(coordinates.lat) || !Number.isFinite(coordinates.lon)) {
        throw new Error('The area search returned invalid coordinates.');
      }
      await findNearby(
        coordinates,
        result.address?.suburb || result.address?.neighbourhood || result.address?.city ||
          result.address?.town || result.address?.village || placeQuery,
        [result.address?.state, result.address?.postcode].filter(Boolean).join(' · ') || 'Approximate location',
      );
    } catch (requestError) {
      if (sequence.current === requestId) {
        setError(requestError.message || t.searchError);
        setLocationLabel(t.chooseLocation);
        setLocationSubtitle(t.locationNotStored);
      }
    } finally {
      if (sequence.current === requestId) setLoading(false);
    }
  };

  const handleRadiusChange = (event) => {
    const selectedRadius = event.target.value;
    setRadius(selectedRadius);
    if (location) findNearby(location, locationLabel, locationSubtitle, selectedRadius);
  };

  const mapUrl = location
    ? `https://www.openstreetmap.org/?${new URLSearchParams({ mlat: location.lat, mlon: location.lon, zoom: '15' })}`
    : 'https://www.openstreetmap.org/';
  const activePlaces = places[kind];
  const kindLabel = kind === 'hospital' ? t.hospitals.toLowerCase() : t.police.toLowerCase();

  return (
    <section className="nearby-page" aria-labelledby="nearby-title">
      <div className="nearby-heading">
        <div className="eyebrow">{t.kicker}</div>
        <h1 id="nearby-title">{t.title}</h1>
        <p>{t.description}</p>
        <div className="nearby-controls">
          <button className="primary" type="button" onClick={locateUser} disabled={loading}>
            <LocateFixed size={17} />{t.useLocation}
          </button>
          <span className="nearby-or">{t.or}</span>
          <form className="nearby-search" onSubmit={searchArea}>
            <label className="sr-only" htmlFor="nearby-query">{t.placePlaceholder}</label>
            <input id="nearby-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.placePlaceholder} />
            <button type="submit" aria-label={t.search} disabled={loading}><Search size={16} />{t.search}</button>
          </form>
        </div>
      </div>

      <div className="nearby-panel">
        <div className="nearby-panel-top">
          <div className="nearby-location">
            <MapPin size={18} aria-hidden="true" />
            <span><strong>{locationLabel}</strong><small>{locationSubtitle}</small></span>
          </div>
          <label className="nearby-radius">
            <span>{t.radius}</span>
            <select value={radius} onChange={handleRadiusChange} aria-label={t.radius}>
              <option value="2000">2 km</option>
              <option value="5000">5 km</option>
              <option value="10000">10 km</option>
            </select>
          </label>
        </div>

        <div className="nearby-tabs" role="tablist" aria-label={t.title}>
          <button type="button" role="tab" aria-selected={kind === 'hospital'} className={kind === 'hospital' ? 'selected' : ''} onClick={() => setKind('hospital')}>
            <Hospital size={16} />{t.hospitals}<span>{places.hospital.length || '—'}</span>
          </button>
          <button type="button" role="tab" aria-selected={kind === 'police'} className={kind === 'police' ? 'selected' : ''} onClick={() => setKind('police')}>
            <Shield size={16} />{t.police}<span>{places.police.length || '—'}</span>
          </button>
          <a href={mapUrl} target="_blank" rel="noopener noreferrer">{t.viewMap}<ExternalLink size={13} /></a>
        </div>

        <div className="nearby-results" role="tabpanel" aria-live="polite">
          {loading && <div className="nearby-message" role="status"><strong>{t.searching}</strong><span>{t.loadingText}</span></div>}
          {!loading && error && <div className="nearby-message is-error" role="alert"><strong>{error === t.notFoundHint ? t.notFound : t.locationError}</strong><span>{error}. {t.errorHint}</span></div>}
          {!loading && !error && !location && <div className="nearby-message"><strong>{t.emptyTitle}</strong><span>{t.emptyText}</span></div>}
          {!loading && !error && location && activePlaces.length === 0 && <div className="nearby-message"><strong>{t.noResults.replace('{kind}', kindLabel)}</strong><span>{t.noResultsHint}</span></div>}
          {!loading && !error && activePlaces.length > 0 && (
            <div className="nearby-place-list">
              {activePlaces.map((place) => {
                const callLink = phoneHref(place.phone || '');
                return (
                  <article className="nearby-place" key={place.id}>
                    <span className={`nearby-place-icon ${kind}`} aria-hidden="true">{kind === 'hospital' ? <Hospital size={17} /> : <Shield size={17} />}</span>
                    <div className="nearby-place-content">
                      <h2 title={place.name}>{place.name || (kind === 'hospital' ? t.unnamedHospital : t.unnamedPolice)}</h2>
                      <span title={place.address}>{place.address || t.addressMissing}</span>
                      <div className="nearby-place-meta">
                        <span>{Number(place.distanceKm).toFixed(1)} km</span>
                        <div>
                          {callLink && <a href={callLink}><Phone size={12} />{t.call}</a>}
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`} target="_blank" rel="noopener noreferrer">{t.directions}<ExternalLink size={12} /></a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <p className="nearby-disclaimer">{t.disclaimer} <a href="tel:112">112</a>.</p>
      </div>
      <div className="nearby-attribution">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></div>
    </section>
  );
}
