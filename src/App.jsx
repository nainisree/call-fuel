import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BatteryCharging,
  Bike,
  Bell,
  Building2,
  CarFront,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Eye,
  EyeOff,
  Fuel,
  LayoutDashboard,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  PlugZap,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { api, collection } from "./api.js";

const serviceOptions = [
  { id: "PETROL", label: "Petrol", icon: Fuel, tone: "orange" },
  { id: "DIESEL", label: "Diesel", icon: Fuel, tone: "blue" },
  { id: "EV_CHARGING", label: "EV charging", icon: Zap, tone: "green" },
  { id: "BATTERY_SWAPPING", label: "Battery swap", icon: BatteryCharging, tone: "purple" },
];

const vehicleOptions = [
  { id: "PETROL_TWO_WHEELER", label: "Bike / scooter", icon: Bike },
  { id: "CAR", label: "Car", icon: CarFront },
  { id: "ELECTRIC_TWO_WHEELER", label: "Electric 2-wheeler", icon: Bike },
  { id: "ELECTRIC_FOUR_WHEELER", label: "Electric car", icon: CarFront },
];

const roleLabels = {
  CONSUMER: "Consumer",
  OUTLET: "Outlet operations",
  INTERNAL: "Company operations",
  SUPER_ADMIN: "Platform admin",
};

function providerId(provider) {
  return provider?.id ?? provider?.providerId ?? provider?.code ?? provider?.name ?? "";
}

function providerName(provider) {
  return provider?.name ?? provider?.displayName ?? provider?.code ?? "Energy partner";
}

function roleOf(user) {
  return String(user?.role ?? "").replace(/^ROLE_/, "").toUpperCase();
}

function serviceId(service) {
  const value = typeof service === "string" ? service : service?.id ?? service?.category ?? service?.code ?? "";
  return String(value).toUpperCase().replaceAll("-", "_").replaceAll(" ", "_");
}

function normalizedServiceId(service) {
  const id = serviceId(service);
  if (id === "EV_CHARGING" || id === "CHARGING") return "EV_CHARGING";
  if (id === "BATTERY_SWAP" || id === "BATTERY_SWAPPING") return "BATTERY_SWAPPING";
  return id;
}

function serviceCode(id) {
  return {
    PETROL: "petrol",
    DIESEL: "diesel",
    EV_CHARGING: "ev-charging",
    BATTERY_SWAPPING: "battery-swap",
  }[normalizedServiceId(id)] ?? String(id).toLowerCase().replaceAll("_", "-");
}

function serviceLabel(service) {
  if (typeof service === "string") {
    return serviceOptions.find((option) => option.id === normalizedServiceId(service))?.label ?? service;
  }
    return service?.label ?? service?.name ?? serviceOptions.find((option) => option.id === normalizedServiceId(service))?.label ?? serviceId(service);
}

function stationServices(station) {
  return station?.services ?? station?.supportedServices ?? (station?.service ? [station.service] : []);
}

function coordinates(station) {
  const lat = Number(station?.latitude ?? station?.lat);
  const lng = Number(station?.longitude ?? station?.lng ?? station?.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

function MapBounds({ points, center }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom: 12 });
    else map.setView(center, center[0] === 22.9734 && center[1] === 78.6569 ? 5 : 12);
  }, [center, map, points]);
  return null;
}

function currency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Price not provided";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
}

function distanceBetween(lat1, lng1, lat2, lng2) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function App() {
  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [stations, setStations] = useState([]);
  const [providerFilter, setProviderFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("CAR");
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState(null);
  const [stationState, setStationState] = useState({ loading: true, error: "" });
  const [providerError, setProviderError] = useState("");
  const [screen, setScreen] = useState("explore");
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const authRequest = useRef(null);
  const [notice, setNotice] = useState("");
  const [bookingBusy, setBookingBusy] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [dashboardState, setDashboardState] = useState({ loading: false, error: "" });

  useEffect(() => {
    const controller = new AbortController();
    api.providers(controller.signal)
      .then((response) => {
        setProviders(collection(response));
        setProviderError("");
      })
      .catch((error) => setProviderError(error.message));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.services(providerFilter || undefined, controller.signal)
      .then((response) => {
        setServices(collection(response));
        setProviderError("");
      })
      .catch((error) => {
        setServices([]);
        setProviderError(error.message);
      });
    return () => controller.abort();
  }, [providerFilter]);

  useEffect(() => {
    const controller = new AbortController();
    const filters = {
      providerId: providerFilter,
      service: serviceFilter ? serviceCode(serviceFilter) : "",
      vehicle: vehicleFilter,
      ...(position ? { lat: position.lat, lng: position.lng, radiusKm: 50 } : {}),
    };
    setStationState({ loading: true, error: "" });
    api.stations(filters, controller.signal)
      .then((response) => {
        setStations(collection(response));
        setStationState({ loading: false, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setStations([]);
          setStationState({ loading: false, error: error.message });
        }
      });
    return () => controller.abort();
  }, [providerFilter, serviceFilter, vehicleFilter, position]);

  useEffect(() => {
    if (!token || !user || screen !== "dashboard") return;
    const controller = new AbortController();
    setDashboardState({ loading: true, error: "" });
    api.dashboard(token, roleOf(user), controller.signal)
      .then((response) => {
        setDashboard(response);
        setDashboardState({ loading: false, error: "" });
      })
      .catch((error) => setDashboardState({ loading: false, error: error.message }));
    return () => controller.abort();
  }, [token, user, screen]);

  const serviceChoices = useMemo(() => {
    if (!services.length) return [];
    return [...new Map(services.map((service) => [normalizedServiceId(service), service])).values()];
  }, [services]);

  const visibleServices = useMemo(() => {
    const supported = new Set(serviceChoices.map(normalizedServiceId));
    return serviceOptions.filter((option) => supported.has(option.id));
  }, [serviceChoices]);

  const filteredStations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stations;
    return stations.filter((station) => [
      station.name,
      station.providerName,
      station.company,
      station.address,
      ...stationServices(station).map(serviceLabel),
    ].filter(Boolean).join(" ").toLowerCase().includes(term));
  }, [search, stations]);

  const points = useMemo(
    () => filteredStations.map(coordinates).filter(Boolean),
    [filteredStations],
  );
  const stationsWithDistance = useMemo(
    () => filteredStations.map((station) => {
      const point = coordinates(station);
      return position && point && station.distanceKm === undefined
        ? { ...station, distanceKm: distanceBetween(position.lat, position.lng, point[0], point[1]) }
        : station;
    }),
    [filteredStations, position],
  );
  const mapCenter = useMemo(
    () => points.length
      ? [points[0][0], points[0][1]]
      : position
        ? [position.lat, position.lng]
        : [22.9734, 78.6569],
    [points, position],
  );

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setNotice("Location is not available in this browser. You can still browse all listed stations.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ lat: coords.latitude, lng: coords.longitude });
        setNotice("Nearby stations are now filtered around your location.");
      },
      () => setNotice("Location permission was not granted. Showing stations without a distance filter."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  async function submitAuth(event) {
    event.preventDefault();
    if (authRequest.current) return;
    const form = new FormData(event.currentTarget);
    const mode = form.get("mode");
    const controller = new AbortController();
    authRequest.current = controller;
    setLoginError("");
    setAuthBusy(true);
    try {
      const response = mode === "register"
        ? await api.register({
          displayName: form.get("displayName"),
          email: form.get("email"),
          password: form.get("password"),
        }, controller.signal)
        : await api.login(form.get("email"), form.get("password"), controller.signal);
      if (controller.signal.aborted || authRequest.current !== controller) return;
      const accessToken = response?.token ?? response?.accessToken;
      const account = response?.user;
      if (!accessToken || !account) throw new Error("The API returned an incomplete sign-in response.");
      setToken(accessToken);
      setUser(account);
      setLoginOpen(false);
      setNotice(`Signed in as ${roleLabels[roleOf(account)] ?? roleOf(account)}.`);
    } catch (error) {
      if (!controller.signal.aborted && authRequest.current === controller) {
        setLoginError(error.message);
      }
    } finally {
      if (authRequest.current === controller) {
        authRequest.current = null;
        setAuthBusy(false);
      }
    }
  }

  function closeAuthModal() {
    authRequest.current?.abort();
    authRequest.current = null;
    setAuthBusy(false);
    setLoginOpen(false);
  }

  function signOut() {
    setToken("");
    setUser(null);
    setDashboard(null);
    setScreen("explore");
    setNotice("You have been signed out.");
  }

  async function requestBooking(station) {
    if (!token || roleOf(user) !== "CONSUMER") {
      setLoginOpen(true);
      setLoginError("Sign in with a consumer account to request a service.");
      return;
    }
    const service = serviceCode(serviceFilter || normalizedServiceId(stationServices(station)[0] || ""));
    setBookingBusy(String(station.id));
    try {
      const result = await api.createBooking(token, {
        stationId: station.id,
        service,
        vehicleType: vehicleFilter,
      });
      setNotice(`Request ${result?.id ? `#${result.id} ` : ""}created with status ${result?.status ?? "received"}. Payment is not charged in mock mode.`);
    } catch (error) {
      setNotice(`Request not placed: ${error.message}`);
    } finally {
      setBookingBusy("");
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setScreen("explore")} aria-label="Call Fuel home">
          <span className="brand-mark"><Fuel size={19} strokeWidth={2.5} /></span>
          <span>call<span className="brand-light">fuel</span><small>ENERGY, IN ONE PLACE</small></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={screen === "explore" ? "nav-link active" : "nav-link"} onClick={() => setScreen("explore")}>Explore</button>
          {user && (
            <button className={screen === "dashboard" ? "nav-link active" : "nav-link"} onClick={() => setScreen("dashboard")}>
              {roleOf(user) === "CONSUMER" ? "My activity" : "Dashboard"}
            </button>
          )}
        </nav>
        <div className="account-actions">
          <span className="coverage-pill"><span /> Pan-India target</span>
          {user ? (
            <div className="account-menu">
              <button className="user-chip" onClick={() => setScreen("dashboard")}><span className="avatar"><UserRound size={15} /></span><span className="user-chip-name">{user.displayName ?? user.name ?? user.email}</span><ChevronDown size={14} /></button>
              <button className="icon-button signout" title="Sign out" onClick={signOut}><LogOut size={17} /></button>
            </div>
          ) : (
            <button className="sign-in-button" onClick={() => { setLoginError(""); setLoginOpen(true); }}><LogIn size={16} /> Sign in</button>
          )}
        </div>
      </header>

      <main>
        {screen === "dashboard" && user
          ? <DashboardView token={token} user={user} data={dashboard} state={dashboardState} onExplore={() => setScreen("explore")} />
          : <ExploreView
            providers={providers}
            providerError={providerError}
            providerFilter={providerFilter}
            setProviderFilter={(value) => { setProviderFilter(value); setServiceFilter(""); }}
            visibleServices={visibleServices}
            serviceFilter={serviceFilter}
            setServiceFilter={setServiceFilter}
            vehicleFilter={vehicleFilter}
            setVehicleFilter={setVehicleFilter}
            search={search}
            setSearch={setSearch}
            stations={stationsWithDistance}
            stationState={stationState}
            points={points}
            mapCenter={mapCenter}
            locationEnabled={Boolean(position)}
            onLocate={requestLocation}
            onBook={requestBooking}
            bookingBusy={bookingBusy}
            user={user}
          />}
      </main>

      <footer className="footer">
        <div className="footer-brand"><Fuel size={15} /> Call Fuel <span>Energy access, connected.</span></div>
        <div className="footer-note"><ShieldCheck size={14} /> Partner data is marked as mock until verified integrations are configured.</div>
        <span>© {new Date().getFullYear()} Call Fuel</span>
      </footer>

      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
      {loginOpen && <AuthModal onClose={closeAuthModal} onSubmit={submitAuth} error={loginError} busy={authBusy} onModeChange={() => setLoginError("")} />}
    </div>
  );
}

function ExploreView(props) {
  const {
    providers, providerError, providerFilter, setProviderFilter,
    visibleServices, serviceFilter, setServiceFilter, vehicleFilter,
    setVehicleFilter, search, setSearch, stations, stationState, points,
    mapCenter, locationEnabled, onLocate, onBook, bookingBusy, user,
  } = props;
  const currentProvider = providers.find((provider) => String(providerId(provider)) === String(providerFilter));
  const searchInput = useRef(null);
  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> ONE NETWORK. EVERY ENERGY STOP.</div>
            <h1>Power your<br /><em>next move.</em></h1>
            <p>Find fuel, EV charging and battery swaps from trusted energy networks across India.</p>
            <div className="hero-meta"><span><ShieldCheck size={15} /> Partner-led network</span><i /> <span><MapPin size={15} /> Built for India</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="hero-sun"><Zap size={42} fill="currentColor" /></div>
            <div className="hero-stat stat-one"><span className="stat-icon"><Fuel size={16} /></span><span><b>Fuel</b><small>Petrol · Diesel</small></span></div>
            <div className="hero-stat stat-two"><span className="stat-icon green"><PlugZap size={16} /></span><span><b>Electric</b><small>Charge · Swap</small></span></div>
            <div className="hero-coordinate">INDIA-WIDE PLATFORM · PARTNER-LED</div>
          </div>
        </div>
      </section>

      <section className="network-wrap">
        <div className="section-heading">
          <div><div className="eyebrow dark"><span className="eyebrow-line" /> DISCOVER THE NETWORK</div><h2>One platform. <em>More ways to move.</em></h2></div>
          <div className="network-tag"><span className="pulse-dot" /> Provider connections <b>{providers.length || "—"}</b></div>
        </div>
        {providerError && <div className="inline-error" role="alert"><Activity size={16} /> Provider data unavailable: {providerError}</div>}
        <div className="provider-row">
          <button className={`provider-card all-card ${!providerFilter ? "selected" : ""}`} onClick={() => setProviderFilter("")}>
            <span className="provider-monogram all-monogram"><Building2 size={19} /></span><span><b>All networks</b><small>Compare available partners</small></span><span className="provider-arrow"><ArrowUpRight size={16} /></span>
          </button>
          {providers.map((provider, index) => {
            const id = providerId(provider);
            return (
              <button key={id || index} className={`provider-card ${String(providerFilter) === String(id) ? "selected" : ""}`} onClick={() => setProviderFilter(String(id))}>
                <span className={`provider-monogram monogram-${index % 5}`}>{providerName(provider).slice(0, 2).toUpperCase()}</span>
                <span><b>{providerName(provider)}</b><small>{provider.integrationMode ?? provider.mode ?? "Mock partner"}{provider.status ? ` · ${String(provider.status).toLowerCase()}` : ""}</small></span>
                <span className="provider-arrow"><ArrowUpRight size={16} /></span>
              </button>
            );
          })}
          {!providers.length && !providerError && <div className="empty-provider">Loading energy partners…</div>}
        </div>

        <div className="finder">
          <div className="finder-top">
            <div><div className="eyebrow dark"><span className="eyebrow-line" /> FIND YOUR NEXT STOP</div><h2>What do you need today?</h2></div>
            <button className={`location-button ${locationEnabled ? "located" : ""}`} onClick={onLocate}><LocateFixed size={16} />{locationEnabled ? "Using your location" : "Use my location"}</button>
          </div>
          <div className="service-grid">
            {visibleServices.map((service) => {
              const info = serviceOptions.find((option) => option.id === serviceId(service));
              const Icon = info?.icon ?? Fuel;
              const id = serviceId(service);
              return <button key={id} onClick={() => setServiceFilter(serviceFilter === id ? "" : id)} className={`service-card ${serviceFilter === id ? "service-active" : ""}`}><span className={`service-icon ${info?.tone ?? "orange"}`}><Icon size={20} /></span><span><b>{serviceLabel(service)}</b><small>{serviceFilter === id ? "Selected" : "Find nearby"}</small></span><span className="service-arrow"><ArrowUpRight size={15} /></span></button>;
            })}
            {!visibleServices.length && <div className="empty-services">Service categories load from the selected provider.</div>}
          </div>
          <div className="vehicle-row">
            <span className="vehicle-label">YOUR VEHICLE</span>
            <div className="vehicle-options">{vehicleOptions.map(({ id, label, icon: Icon }) => <button key={id} className={`vehicle-option ${vehicleFilter === id ? "vehicle-active" : ""}`} onClick={() => setVehicleFilter(id)}><Icon size={16} />{label}</button>)}</div>
          </div>
        </div>

        <section className="stations-section">
          <div className="stations-head">
            <div><div className="eyebrow dark"><span className="eyebrow-line" /> AROUND YOUR ROUTE</div><h2>Energy, <em>within reach.</em></h2><p className="section-subtitle">{currentProvider ? `Showing ${providerName(currentProvider)}` : "Compare stations from connected energy partners"}{serviceFilter ? ` · ${serviceOptions.find((option) => option.id === serviceFilter)?.label ?? serviceFilter}` : ""}</p></div>
            <div className="search-box"><Search size={17} /><input ref={searchInput} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search station, area, network…" /><kbd>⌘ K</kbd></div>
          </div>
          <div className="station-layout">
            <div className="station-list">
              {stationState.loading && <div className="station-state"><span className="spinner" /> Finding available stations…</div>}
              {!stationState.loading && stationState.error && <div className="station-state error-state"><Activity size={18} /><div><b>Could not load station data</b><small>{stationState.error}</small></div></div>}
              {!stationState.loading && !stationState.error && !stations.length && <div className="station-state"><MapPin size={20} /><div><b>No matching stations found</b><small>Try another service, vehicle or provider.</small></div></div>}
              {!stationState.loading && !stationState.error && stations.map((station, index) => <StationCard key={station.id ?? index} station={station} onBook={onBook} bookingBusy={bookingBusy} user={user} />)}
            </div>
            <div className="map-frame">
              <div className="map-topline"><span><MapPin size={14} /> STATION MAP</span><span className="map-live"><span className="pulse-dot" /> {stationState.loading ? "Updating" : `${stations.length} results`}</span></div>
              <MapContainer center={mapCenter} zoom={points.length > 1 ? 5 : 12} scrollWheelZoom className="leaflet-map">
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapBounds points={points} center={mapCenter} />
                {stations.map((station, index) => {
                  const point = coordinates(station);
                  if (!point) return null;
                  const marker = divIcon({ className: "station-marker-wrap", html: `<span class="station-marker">${index + 1}</span>`, iconSize: [30, 36], iconAnchor: [15, 32] });
                  return <Marker key={station.id ?? index} position={point} icon={marker}><Popup><strong>{station.name}</strong><br />{station.providerName ?? station.company ?? ""}<br />{station.address ?? ""}<br /><a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${point[0]},${point[1]}`}>Directions</a></Popup></Marker>;
                })}
              </MapContainer>
              <div className="map-legend"><span><i className="legend-fuel" /> Fuel</span><span><i className="legend-electric" /> Electric</span><span className="map-source">OpenStreetMap</span></div>
            </div>
          </div>
        </section>
      </section>
    </>
  );
}

function StationCard({ station, onBook, bookingBusy, user }) {
  const services = stationServices(station);
  const firstService = services[0];
  const label = serviceLabel(firstService ?? station.category ?? "Energy");
  const point = coordinates(station);
  const price = station.pricePerUnit ?? station.price ?? null;
  const available = station.availability ?? station.availabilityStatus ?? "Status not provided";
  const availabilityText = typeof available === "boolean"
    ? available ? "available" : "unavailable"
    : String(available).replaceAll("_", " ").toLowerCase();
  const isAvailable = availabilityText === "available" || ["in stock", "open", "active", "operational"].includes(availabilityText);
  const distance = station.distanceKm ?? station.distanceKilometers;
  const mock = String(station.integrationMode ?? station.mode ?? "MOCK").toUpperCase() !== "LIVE";
  return (
    <article className="station-card">
      <div className="station-card-head">
        <span className={`station-type-icon ${serviceOptions.find((option) => option.id === serviceId(firstService))?.tone ?? "green"}`}>{serviceId(firstService).includes("EV") || serviceId(firstService).includes("BATTERY") ? <Zap size={18} /> : <Fuel size={18} />}</span>
        <div className="station-title"><div className="station-title-line"><h3>{station.name ?? "Energy station"}</h3>{mock && <span className="mock-tag">MOCK DATA</span>}</div><p>{station.providerName ?? station.company ?? "Network partner"} <span>·</span> {label}</p></div>
        <button className="more-button" title="View station details"><ArrowUpRight size={17} /></button>
      </div>
      <div className="station-address"><MapPin size={14} /><span>{station.address ?? "Address not provided"}</span>{distance !== undefined && <b>{Number(distance).toFixed(1)} km</b>}</div>
      <div className="station-details">
        <div><span className={`availability-dot ${isAvailable ? "is-available" : ""}`} />{availabilityText}</div>
        <div><Clock3 size={14} />{station.operatingHours ?? station.hours ?? "Hours not provided"}</div>
        <div><CircleDollarSign size={14} />{currency(price)}{station.unit ? ` / ${station.unit}` : ""}</div>
      </div>
      <div className="station-services">{services.slice(0, 3).map((service) => <span key={serviceId(service)}>{serviceLabel(service)}</span>)}{station.vehicleTypes?.slice(0, 2).map((vehicle) => <span key={vehicle} className="vehicle-tag">{String(vehicle).replaceAll("_", " ").toLowerCase()}</span>)}</div>
      <div className="station-actions">
        {point && <a className="directions-link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${point[0]},${point[1]}`}><Navigation size={14} /> Directions</a>}
        <button className="request-button" disabled={bookingBusy === String(station.id)} onClick={() => onBook(station)}>{bookingBusy === String(station.id) ? "Sending…" : user ? "Request service" : "Sign in to request"}<ArrowUpRight size={14} /></button>
      </div>
    </article>
  );
}

function AuthModal({ onClose, onSubmit, error, busy, onModeChange }) {
  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const changeMode = () => {
    setRegister((current) => !current);
    setShowPassword(false);
    onModeChange();
  };

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [busy, onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" aria-describedby="auth-description">
        <aside className="auth-story" aria-hidden="true">
          <span className="auth-story-brand"><span className="auth-story-mark"><Fuel size={18} /></span> call<span>fuel</span></span>
          <div className="auth-story-copy">
            <span className="auth-story-kicker"><i /> BUILT FOR THE WAY YOU MOVE</span>
            <h2>Every stop,<br />{" "}a smarter <em>journey.</em></h2>
            <p>Find trusted fuel, charging and battery-swap services in one place.</p>
          </div>
          <div className="auth-route-card">
            <div className="auth-route-map"><span className="auth-route-line" /><i className="route-pin route-pin-start" /><i className="route-pin route-pin-end"><Zap size={11} /></i><span className="route-map-label">YOUR NEXT STOP</span></div>
            <div className="auth-route-details"><span className="route-status"><i /> NETWORK READY</span><b>Keep moving, with confidence.</b></div>
          </div>
          <div className="auth-story-foot"><ShieldCheck size={14} /> A secure account, wherever you go</div>
        </aside>
        <div className="auth-panel">
          <button className="modal-close" onClick={onClose} aria-label="Close sign in"><X size={18} /></button>
          <div className="auth-panel-top">
            <div className="eyebrow dark"><span className="eyebrow-line" /> CALL FUEL ACCOUNT</div>
            <span className="auth-panel-step">{register ? "01 / 01" : "WELCOME BACK"}</span>
          </div>
          <h1 id="auth-title">{register ? "Join the journey." : "Good to see you."}</h1>
          <p id="auth-description">{register ? "Create your free account to manage vehicles and service requests." : "Sign in to pick up right where your journey takes you."}</p>
          <form onSubmit={onSubmit} aria-busy={busy}>
            <input type="hidden" name="mode" value={register ? "register" : "login"} />
            {register && <label>Full name<input name="displayName" autoComplete="name" required maxLength={120} placeholder="Your name" /></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" /></label>
            <label>Password
              <span className="auth-password-field">
                <input name="password" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : undefined} maxLength={72} placeholder={register ? "At least 8 characters" : "Enter your password"} />
                <button type="button" className="password-visibility" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? <><span className="auth-spinner" />{register ? "Creating account…" : "Signing in…"}</> : <>{register ? "Create your account" : "Sign in to Call Fuel"}<ArrowUpRight size={17} /></>}</button>
          </form>
          <div className="auth-switch">{register ? "Already have an account?" : "New to Call Fuel?"}<button onClick={changeMode} disabled={busy}>{register ? "Sign in" : "Create account"}</button></div>
          <small className="auth-security"><ShieldCheck size={14} /> Your account is protected with secure sign-in</small>
        </div>
      </section>
    </div>
  );
}

function DashboardView({ token, user, data, state, onExplore }) {
  const role = roleOf(user);
  const label = roleLabels[role] ?? "Account";
  const [dashboardData, setDashboardData] = useState(data);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleState, setVehicleState] = useState({ loading: false, error: "" });
  const [vehicleForm, setVehicleForm] = useState(false);
  const [vehicleSaving, setVehicleSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [providerConfigs, setProviderConfigs] = useState([]);
  const [providerConfigState, setProviderConfigState] = useState({ loading: false, error: "" });
  useEffect(() => setDashboardData(data), [data]);
  useEffect(() => {
    if (role !== "CONSUMER" || !token) return;
    const controller = new AbortController();
    setVehicleState({ loading: true, error: "" });
    api.vehicles(token, controller.signal)
      .then((response) => {
        setVehicles(collection(response));
        setVehicleState({ loading: false, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") setVehicleState({ loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [role, token]);
  useEffect(() => {
    if (role !== "SUPER_ADMIN" || !token) return;
    const controller = new AbortController();
    setProviderConfigState({ loading: true, error: "" });
    api.adminProviders(token, controller.signal)
      .then((response) => {
        setProviderConfigs(collection(response));
        setProviderConfigState({ loading: false, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") setProviderConfigState({ loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [role, token]);
  const stats = dashboardData?.stats ?? {};
  const records = dashboardData?.records ?? dashboardData?.bookings ?? dashboardData?.transactions ?? [];
  const outletStations = dashboardData?.stations ?? dashboardData?.outlets ?? (role === "OUTLET" ? records : []);
  const statEntries = Object.entries(stats);
  const dashboardIcon = role === "OUTLET" ? Store : role === "INTERNAL" ? Building2 : role === "SUPER_ADMIN" ? ShieldCheck : LayoutDashboard;
  const Icon = dashboardIcon;
  async function addVehicle(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setVehicleSaving(true);
    setVehicleState({ loading: false, error: "" });
    try {
      await api.createVehicle(token, {
        vehicleType: form.get("vehicleType"),
        make: form.get("make"),
        model: form.get("model"),
        registrationNumber: form.get("registrationNumber"),
      });
      const response = await api.vehicles(token);
      setVehicles(collection(response));
      setVehicleForm(false);
    } catch (error) {
      setVehicleState({ loading: false, error: error.message });
    } finally {
      setVehicleSaving(false);
    }
  }
  async function changeAvailability(stationId, availability) {
    setActionError("");
    setUpdatingId(String(stationId));
    const available = availability === true || availability === "true";
    try {
      await api.updateOutletAvailability(token, stationId, available);
      setDashboardData((current) => {
        const key = current?.stations ? "stations" : current?.outlets ? "outlets" : "records";
        return {
          ...current,
          [key]: (current?.[key] ?? []).map((station) =>
            String(station.id) === String(stationId) ? { ...station, availability: available } : station),
        };
      });
    } catch (error) {
      setActionError(`Availability was not updated: ${error.message}`);
    } finally {
      setUpdatingId("");
    }
  }
  async function saveProviderConfig(provider, event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = provider.code;
    setActionError("");
    setUpdatingId(String(code));
    try {
      const updated = await api.updateProvider(token, code, {
        integrationMode: "MOCK",
        baseUrl: form.get("baseUrl"),
        timeoutMs: Number(form.get("timeoutMs")),
        authMode: form.get("authMode"),
      });
      setProviderConfigs((current) => current.map((entry) => entry.code === code ? { ...entry, ...updated } : entry));
    } catch (error) {
      setActionError(`Provider settings for ${code} were not updated: ${error.message}`);
    } finally {
      setUpdatingId("");
    }
  }
  return (
    <section className="dashboard-page">
      <div className="dashboard-hero">
        <div><div className="eyebrow"><span className="eyebrow-line" /> SECURE WORKSPACE · {label.toUpperCase()}</div><h1>Your energy<br /><em>command centre.</em></h1><p>Welcome, {user.displayName ?? user.name ?? user.email}. Your view is scoped to your account permissions.</p></div>
        <div className="dashboard-emblem"><Icon size={38} /><span>{label}</span></div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-toolbar"><div><h2>{role === "CONSUMER" ? "My activity" : `${label} dashboard`}</h2><p>Live data is returned by your authenticated API session.</p></div><button className="location-button" onClick={onExplore}><Search size={15} /> Explore network</button></div>
        {state.loading && <div className="dashboard-state"><span className="spinner" /> Loading your dashboard…</div>}
        {state.error && <div className="inline-error" role="alert"><Activity size={16} /> Could not load dashboard: {state.error}</div>}
        {actionError && <div className="inline-error" role="alert"><Activity size={16} /> {actionError}</div>}
        {!state.loading && !state.error && data && <>
          <div className="stats-grid">
            {(statEntries.length ? statEntries : [["account", label], ["status", "Connected"]]).map(([key, value], index) => <div className="stat-card" key={key}><span className={`stat-card-icon tone-${index % 4}`}>{index === 0 ? <Activity size={18} /> : index === 1 ? <CircleDollarSign size={18} /> : index === 2 ? <Users size={18} /> : <Store size={18} />}</span><small>{String(key).replaceAll(/([A-Z])/g, " $1").replaceAll("_", " ")}</small><strong>{typeof value === "number" ? new Intl.NumberFormat("en-IN").format(value) : String(value)}</strong><span className="stat-card-caption"><ArrowUpRight size={12} /> Updated by platform API</span></div>)}
          </div>
          {role === "CONSUMER" && <div className="records-panel vehicle-panel"><div className="panel-title"><span><CarFront size={17} /> My vehicles</span><button className="text-button" onClick={() => setVehicleForm(!vehicleForm)}>{vehicleForm ? "Cancel" : "Add vehicle"}<ArrowUpRight size={14} /></button></div>
            {vehicleForm && <form className="vehicle-form" onSubmit={addVehicle}><label>Vehicle type<select name="vehicleType" required defaultValue="CAR">{vehicleOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label><label>Make<input name="make" required placeholder="e.g. Tata" /></label><label>Model<input name="model" required placeholder="e.g. Nexon EV" /></label><label>Registration<input name="registrationNumber" placeholder="Optional" /></label><button className="request-button" disabled={vehicleSaving}>{vehicleSaving ? "Saving…" : "Save vehicle"}</button></form>}
            {vehicleState.loading && <div className="empty-inline">Loading your vehicles…</div>}
            {vehicleState.error && <div className="inline-error" role="alert">{vehicleState.error}</div>}
            {!vehicleState.loading && !vehicleState.error && vehicles.length > 0 && <div className="vehicle-list">{vehicles.map((vehicle, index) => <div className="vehicle-entry" key={vehicle.id ?? index}><span className="vehicle-entry-icon">{String(vehicle.vehicleType ?? vehicle.type).includes("ELECTRIC") ? <Zap size={17} /> : <CarFront size={17} />}</span><span><b>{[vehicle.make, vehicle.model].filter(Boolean).join(" ") || vehicle.name || "Vehicle"}</b><small>{String(vehicle.vehicleType ?? vehicle.type ?? "").replaceAll("_", " ")}{vehicle.registrationNumber ? ` · ${vehicle.registrationNumber}` : ""}</small></span></div>)}</div>}
            {!vehicleState.loading && !vehicleState.error && !vehicles.length && !vehicleForm && <div className="empty-inline">No vehicles added yet. Add one to make service requests quicker.</div>}
          </div>}
          {role === "OUTLET" && <div className="records-panel"><div className="panel-title"><span><Store size={17} /> Outlet availability</span><small>Changes are recorded by the API</small></div>
            {outletStations.length ? <div className="availability-list">{outletStations.map((station, index) => <div className="availability-row" key={station.id ?? index}><span><b>{station.name ?? station.stationName ?? "Outlet"}</b><small>{station.address ?? station.providerName ?? "Outlet status"}</small></span><select aria-label={`Availability for ${station.name ?? "outlet"}`} value={station.availability === false ? "false" : "true"} disabled={updatingId === String(station.id)} onChange={(event) => changeAvailability(station.id, event.target.value)}><option value="true">Available</option><option value="false">Unavailable</option></select></div>)}</div> : <p className="empty-inline">No outlet stations are assigned to this account.</p>}
          </div>}
          {role === "SUPER_ADMIN" && <div className="health-panel"><div className="panel-title"><span><Activity size={17} /> Provider integrations</span><small>Secrets are not exposed or stored in this form</small></div>
            {providerConfigState.loading && <p className="empty-inline">Loading provider settings…</p>}
            {providerConfigState.error && <div className="inline-error" role="alert">Provider settings unavailable: {providerConfigState.error}</div>}
            {!providerConfigState.loading && !providerConfigState.error && <div className="provider-config-list">{providerConfigs.map((provider) => <form className="provider-config-row" key={provider.code} onSubmit={(event) => saveProviderConfig(provider, event)}>
              <div className="provider-config-name"><span className={`health-dot ${String(provider.health).toLowerCase() === "mock" ? "healthy" : ""}`} /><span><b>{provider.name ?? provider.code}</b><small>{provider.health ?? "Unknown"} · live mode requires partner implementation and credentials</small></span></div>
              <label>Mode<select name="integrationMode" value="MOCK" disabled aria-label={`Integration mode for ${provider.name ?? provider.code}`}><option value="MOCK">MOCK</option></select></label>
              <label>Base URL<input name="baseUrl" type="url" defaultValue={provider.baseUrl ?? ""} placeholder="Optional; HTTPS only" /></label>
              <label>Timeout (ms)<input name="timeoutMs" type="number" min="100" max="120000" defaultValue={provider.timeoutMs ?? 3000} required /></label>
              <label>Auth mode<select name="authMode" defaultValue={provider.authMode ?? "NONE"}><option value="NONE">None</option><option value="API_KEY">API key (secret managed separately)</option><option value="OAUTH2">OAuth 2.0</option></select></label>
              <button className="request-button" disabled={updatingId === String(provider.code)}>{updatingId === String(provider.code) ? "Saving…" : "Save mock settings"}</button>
            </form>)}</div>}
            {!providerConfigState.loading && !providerConfigState.error && !providerConfigs.length && <p className="empty-inline">No provider settings were returned.</p>}
          </div>}
          <div className="records-panel"><div className="panel-title"><span><LayoutDashboard size={17} /> {role === "CONSUMER" ? "Recent requests" : "Recent activity"}</span><button className="text-button" onClick={onExplore}>Explore stations <ArrowUpRight size={14} /></button></div>
            {records.length ? <div className="table-scroll"><table><thead><tr><th>Reference</th><th>{role === "CONSUMER" ? "Station" : "Activity"}</th><th>Service</th><th>Status</th><th>Payment</th></tr></thead><tbody>{records.map((record, index) => <tr key={record.id ?? index}><td className="record-id">#{record.id ?? record.reference ?? index + 1}</td><td>{record.stationName ?? record.station?.name ?? record.description ?? "—"}</td><td>{serviceLabel(record.service ?? record.category ?? "—")}</td><td><span className="status-badge">{String(record.status ?? "—").replaceAll("_", " ")}</span></td><td>{record.paymentStatus ?? "Mock / not charged"}</td></tr>)}</tbody></table></div> : <div className="empty-records"><span className="empty-record-icon"><Bell size={20} /></span><b>No activity yet</b><small>Requests and reports will appear here when available.</small><button onClick={onExplore}>Find a station <ArrowUpRight size={14} /></button></div>}
          </div>
        </>}
        {!state.loading && !state.error && !data && <div className="dashboard-state"><span className="empty-record-icon"><LayoutDashboard size={20} /></span><div><b>Dashboard data is not available</b><small>The API did not return dashboard information for this role.</small></div></div>}
      </div>
    </section>
  );
}

export default App;
