import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, UrlTile } from "react-native-maps";
import * as Device from "expo-device";
import Constants from "expo-constants";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { api, collection } from "./mobile/api.js";

const TOKEN_KEY = "callfuel.access-token";
const NOTIFICATION_KEY = "callfuel.local-notifications";
const PUSH_TOKEN_KEY = "callfuel.expo-push-token";
const SERVICE_OPTIONS = [
  { code: "petrol", label: "Petrol" },
  { code: "diesel", label: "Diesel" },
  { code: "ev-charging", label: "EV charging" },
  { code: "battery-swap", label: "Battery swap" },
];
const VEHICLE_OPTIONS = [
  { code: "PETROL_TWO_WHEELER", label: "Bike / scooter" },
  { code: "CAR", label: "Car" },
  { code: "ELECTRIC_TWO_WHEELER", label: "Electric 2-wheeler" },
  { code: "ELECTRIC_FOUR_WHEELER", label: "Electric car" },
];
const DEFAULT_REGION = {
  latitude: 22.9734,
  longitude: 78.6569,
  latitudeDelta: 6,
  longitudeDelta: 6,
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function roleOf(user) {
  return String(user?.role ?? "").replace(/^ROLE_/, "").toUpperCase();
}

function serviceCode(service) {
  const raw = typeof service === "string"
    ? service
    : service?.category ?? service?.code ?? service?.name ?? service?.label ?? "";
  const normalized = String(raw).toLowerCase().replaceAll("_", "-").replaceAll(" ", "-");
  if (normalized.includes("battery")) return "battery-swap";
  if (normalized.includes("charg")) return "ev-charging";
  return normalized;
}

function serviceLabel(service) {
  const code = serviceCode(service);
  return SERVICE_OPTIONS.find((option) => option.code === code)?.label
    ?? (typeof service === "string" ? service : service?.label ?? service?.name ?? code);
}

function stationPoint(station) {
  const latitude = Number(station?.latitude ?? station?.lat);
  const longitude = Number(station?.longitude ?? station?.lng ?? station?.lon);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

function distanceKm(from, to) {
  const radians = (value) => value * Math.PI / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLng = radians(to.longitude - from.longitude);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount)
    : "Price not provided";
}

function Button({ title, onPress, disabled = false, secondary = false, compact = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        compact && styles.buttonCompact,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
    </Pressable>
  );
}

function Chip({ title, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{title}</Text>
    </Pressable>
  );
}

function Field({ label, value, onChangeText, placeholder, secureTextEntry = false, keyboardType }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={secureTextEntry || keyboardType === "email-address" ? "none" : "sentences"}
        autoCorrect={keyboardType !== "email-address"}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        secureTextEntry={secureTextEntry}
        style={styles.input}
        value={value}
      />
    </View>
  );
}

const COLORS = {
  ink: "#17221d",
  muted: "#78817b",
  orange: "#f56b36",
  orangeLight: "#fff0e9",
  green: "#21694c",
  greenLight: "#eaf4ed",
  paper: "#f7f7f4",
  white: "#ffffff",
  line: "#e9ebe7",
  blue: "#e9f1fb",
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState("Stations");
  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [stations, setStations] = useState([]);
  const [providerFilter, setProviderFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("CAR");
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState(null);
  const [catalogState, setCatalogState] = useState({ loading: true, error: "" });
  const [dashboard, setDashboard] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [adminProviders, setAdminProviders] = useState([]);
  const [dashboardState, setDashboardState] = useState({ loading: false, error: "" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [vehicleType, setVehicleType] = useState("PETROL_TWO_WHEELER");
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleRegistration, setVehicleRegistration] = useState("");
  const [vehicleBusy, setVehicleBusy] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [remotePushRegistered, setRemotePushRegistered] = useState(false);
  const [providerConfig, setProviderConfig] = useState({});
  const [savingProvider, setSavingProvider] = useState("");

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        if (Platform.OS === "web") return;
        const notifications = await SecureStore.getItemAsync(NOTIFICATION_KEY);
        if (active) setNotificationEnabled(notifications === "enabled");
        const pushToken = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
        if (active) setRemotePushRegistered(Boolean(pushToken));
        const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!savedToken) return;
        const account = await api.me(savedToken);
        if (!active) return;
        setToken(savedToken);
        setUser(account?.user ?? account);
      } catch (error) {
        if (error.status === 401) {
          try {
            await SecureStore.deleteItemAsync(TOKEN_KEY);
          } catch (clearError) {
            if (active) setNotice(`Session could not be cleared: ${clearError.message}`);
          }
        }
        if (active) {
          setNotice(error.status === 401
            ? "Your session expired. Please sign in again."
            : `Could not restore the session: ${error.message}`);
        }
      } finally {
        if (active) setBooting(false);
      }
    }
    restoreSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(() => {
      setNotice("You have a new Call Fuel notification.");
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.providers(controller.signal)
      .then((response) => setProviders(collection(response)))
      .catch((error) => {
        if (error.name !== "AbortError") setNotice(error.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.services(providerFilter || undefined, controller.signal)
      .then((response) => setServices(collection(response)))
      .catch((error) => {
        if (error.name !== "AbortError") setNotice(error.message);
      });
    return () => controller.abort();
  }, [providerFilter]);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogState({ loading: true, error: "" });
    api.stations({
      providerId: providerFilter,
      service: serviceFilter,
      vehicle: vehicleFilter,
      ...(position ? { lat: position.latitude, lng: position.longitude, radiusKm: 50 } : {}),
    }, controller.signal)
      .then((response) => {
        setStations(collection(response));
        setCatalogState({ loading: false, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setStations([]);
          setCatalogState({ loading: false, error: error.message });
        }
      });
    return () => controller.abort();
  }, [providerFilter, serviceFilter, vehicleFilter, position]);

  useEffect(() => {
    if (!token || !user) return undefined;
    const controller = new AbortController();
    setDashboardState({ loading: true, error: "" });
    const requests = [api.dashboard(token, roleOf(user), controller.signal)];
    if (roleOf(user) === "CONSUMER") {
      requests.push(api.bookings(token, controller.signal), api.vehicles(token, controller.signal));
    }
    if (roleOf(user) === "SUPER_ADMIN") requests.push(api.adminProviders(token, controller.signal));
    Promise.all(requests)
      .then(([dashboardData, bookingData, vehicleData, providersData]) => {
        setDashboard(dashboardData);
        if (bookingData) setBookings(collection(bookingData));
        if (vehicleData) setVehicles(collection(vehicleData));
        if (providersData) setAdminProviders(collection(providersData));
        setDashboardState({ loading: false, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") setDashboardState({ loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [token, user, refreshKey]);

  const visibleServices = useMemo(() => {
    const supported = new Set(services.map(serviceCode));
    return SERVICE_OPTIONS.filter((service) => supported.has(service.code));
  }, [services]);

  const visibleStations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stations;
    return stations.filter((station) => [
      station.name,
      station.providerName,
      station.address,
      ...(station.services ?? []),
    ].filter(Boolean).join(" ").toLowerCase().includes(term));
  }, [search, stations]);

  const tabs = roleOf(user) === "CONSUMER"
    ? ["Stations", "Activity", "Vehicles", "Profile"]
    : ["Stations", "Operations", "Profile"];

  async function submitAuth() {
    setAuthError("");
    setAuthBusy(true);
    try {
      const response = authMode === "register"
        ? await api.register({ displayName, email, password })
        : await api.login(email, password);
      const accessToken = response?.token;
      const account = response?.user;
      if (!accessToken || !account) throw new Error("The API returned an incomplete sign-in response.");
      if (Platform.OS !== "web") await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
      setToken(accessToken);
      setUser(account);
      setActiveTab("Stations");
      setPassword("");
      setNotice(`Signed in as ${account.displayName ?? account.email}.`);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    let remoteCleanupWarning = "";
    try {
      await api.deletePushTokens(token);
    } catch (error) {
      remoteCleanupWarning = ` Remote notification registration could not be removed: ${error.message}`;
    }
    try {
      if (Platform.OS !== "web") await SecureStore.deleteItemAsync(TOKEN_KEY);
      if (Platform.OS !== "web") await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
      setToken("");
      setUser(null);
      setDashboard(null);
      setBookings([]);
      setVehicles([]);
      setRemotePushRegistered(false);
      setActiveTab("Stations");
      setNotice(`You have been signed out.${remoteCleanupWarning}`);
    } catch (error) {
      setNotice(`Could not clear the secure session: ${error.message}`);
    }
  }

  async function requestLocation() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setNotice("Location permission is off. You can still search stations.");
        return;
      }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPosition({ latitude: result.coords.latitude, longitude: result.coords.longitude });
      setNotice("Nearby stations are filtered around your location.");
    } catch (error) {
      setNotice(`Could not read your location: ${error.message}`);
    }
  }

  async function createBooking(station) {
    if (!token || roleOf(user) !== "CONSUMER") {
      setNotice("Sign in with a consumer account to create a service request.");
      return;
    }
    const service = serviceFilter || serviceCode(station.services?.[0] ?? "");
    try {
      const result = await api.createBooking(token, {
        stationId: station.id,
        service,
        vehicleType: vehicleFilter,
      });
      setRefreshKey((value) => value + 1);
      setNotice(`Request #${result.id} created. Payment is not charged in mock mode.`);
      if (notificationEnabled) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Call Fuel request received",
            body: `Your request for ${serviceLabel(service)} was recorded.`,
          },
          trigger: null,
        });
      }
    } catch (error) {
      setNotice(`Request not placed: ${error.message}`);
    }
  }

  async function addVehicle() {
    if (!vehicleMake.trim() || !vehicleModel.trim()) {
      setNotice("Enter the vehicle make and model.");
      return;
    }
    setVehicleBusy(true);
    try {
      await api.createVehicle(token, {
        vehicleType,
        make: vehicleMake.trim(),
        model: vehicleModel.trim(),
        registrationNumber: vehicleRegistration.trim() || null,
      });
      setVehicleMake("");
      setVehicleModel("");
      setVehicleRegistration("");
      setRefreshKey((value) => value + 1);
      setNotice("Vehicle saved.");
    } catch (error) {
      setNotice(`Could not save vehicle: ${error.message}`);
    } finally {
      setVehicleBusy(false);
    }
  }

  async function toggleAvailability(station) {
    try {
      await api.updateOutletAvailability(token, station.id, !station.availability);
      setRefreshKey((value) => value + 1);
      setNotice("Outlet availability updated.");
    } catch (error) {
      setNotice(`Could not update availability: ${error.message}`);
    }
  }

  async function saveProvider(provider) {
    const config = providerConfig[provider.code] ?? {};
    setSavingProvider(provider.code);
    try {
      await api.updateProvider(token, provider.code, {
        integrationMode: "MOCK",
        baseUrl: config.baseUrl ?? provider.baseUrl ?? "",
        timeoutMs: Number(config.timeoutMs ?? provider.timeoutMs ?? 3000),
        authMode: config.authMode ?? provider.authMode ?? "NONE",
      });
      setRefreshKey((value) => value + 1);
      setNotice(`${provider.name} remains in mock mode. No live credentials were stored.`);
    } catch (error) {
      setNotice(`Could not save provider configuration: ${error.message}`);
    } finally {
      setSavingProvider("");
    }
  }

  async function enableNotifications() {
    try {
      if (Platform.OS === "web") {
        setNotice("Native notification permissions are available in the Android and iOS apps.");
        return;
      }
      const current = await Notifications.getPermissionsAsync();
      const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
      if (!permission.granted) {
        setNotice("Notification permission was not granted.");
        return;
      }
      setNotificationEnabled(true);
      await SecureStore.setItemAsync(NOTIFICATION_KEY, "enabled");
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId || !Device.isDevice) {
        setNotice("Local booking notifications are enabled. Remote pushes require an EAS project and a physical device.");
        return;
      }
      const result = await Notifications.getExpoPushTokenAsync({ projectId });
      await api.registerPushToken(token, result.data, Platform.OS.toUpperCase());
      await SecureStore.setItemAsync(PUSH_TOKEN_KEY, result.data);
      setRemotePushRegistered(true);
      setNotice("Remote notification token registered. Delivery still requires configured FCM/APNs credentials.");
    } catch (error) {
      setNotice(`Could not enable notifications: ${error.message}`);
    }
  }

  async function openDirections(station) {
    const point = stationPoint(station);
    if (!point) {
      setNotice("Directions are unavailable because this station has no coordinates.");
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      setNotice(`Could not open directions: ${error.message}`);
    }
  }

  if (booting) {
    return <LoadingScreen label="Restoring secure session…" />;
  }

  if (!token || !user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.authPage} keyboardShouldPersistTaps="handled">
          <View style={styles.brandMark}><Text style={styles.brandGlyph}>↗</Text></View>
          <Text style={styles.brand}>call<Text style={styles.brandLight}>fuel</Text></Text>
          <Text style={styles.eyebrow}>INDIA'S FUEL & EV ENERGY NETWORK</Text>
          <Text style={styles.heroTitle}>{authMode === "login" ? "Energy access, connected." : "Create your account."}</Text>
          <Text style={styles.bodyText}>Find partner-listed petrol, diesel, charging, and battery-swap locations.</Text>
          {authMode === "register" && (
            <Field label="Name" value={displayName} onChangeText={setDisplayName} placeholder="Your name" />
          )}
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.in" keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
          {authError ? <Text accessibilityRole="alert" style={styles.errorText}>{authError}</Text> : null}
          <Button
            title={authBusy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create consumer account"}
            onPress={submitAuth}
            disabled={authBusy || !email.trim() || password.length < 8 || (authMode === "register" && !displayName.trim())}
          />
          <Pressable onPress={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }}>
            <Text style={styles.authSwitch}>
              {authMode === "login" ? "New to Call Fuel? Create an account" : "Already registered? Sign in"}
            </Text>
          </Pressable>
          <Text style={styles.disclaimer}>Partner data and bookings are mock-first. No fuel delivery or payment is represented as live.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.appShell}>
        <View style={styles.header}>
          <View style={styles.brandMarkSmall}><Text style={styles.brandGlyphSmall}>↗</Text></View>
          <Text style={styles.headerBrand}>call<Text style={styles.brandLight}>fuel</Text></Text>
          <View style={styles.rolePill}><Text style={styles.rolePillText}>{roleOf(user).replaceAll("_", " ")}</Text></View>
        </View>

        {notice ? (
          <Pressable accessibilityRole="button" onPress={() => setNotice("")} style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
            <Text style={styles.dismiss}>×</Text>
          </Pressable>
        ) : null}

        <View style={styles.main}>
          {activeTab === "Stations" && (
            <StationsScreen
              providers={providers}
              services={visibleServices}
              stations={visibleStations}
              providerFilter={providerFilter}
              serviceFilter={serviceFilter}
              vehicleFilter={vehicleFilter}
              search={search}
              position={position}
              state={catalogState}
              isConsumer={roleOf(user) === "CONSUMER"}
              onProvider={setProviderFilter}
              onService={setServiceFilter}
              onVehicle={setVehicleFilter}
              onSearch={setSearch}
              onLocate={requestLocation}
              onBook={createBooking}
              onDirections={openDirections}
            />
          )}
          {activeTab === "Activity" && <ActivityScreen bookings={bookings} onExplore={() => setActiveTab("Stations")} />}
          {activeTab === "Vehicles" && (
            <VehiclesScreen
              vehicles={vehicles}
              vehicleType={vehicleType}
              vehicleMake={vehicleMake}
              vehicleModel={vehicleModel}
              vehicleRegistration={vehicleRegistration}
              busy={vehicleBusy}
              onType={setVehicleType}
              onMake={setVehicleMake}
              onModel={setVehicleModel}
              onRegistration={setVehicleRegistration}
              onAdd={addVehicle}
            />
          )}
          {activeTab === "Operations" && (
            <OperationsScreen
              user={user}
              dashboard={dashboard}
              adminProviders={adminProviders}
              state={dashboardState}
              providerConfig={providerConfig}
              savingProvider={savingProvider}
              onRefresh={() => setRefreshKey((value) => value + 1)}
              onAvailability={toggleAvailability}
              onProviderConfig={setProviderConfig}
              onSaveProvider={saveProvider}
            />
          )}
          {activeTab === "Profile" && (
            <ProfileScreen
              user={user}
              notificationEnabled={notificationEnabled}
              remotePushRegistered={remotePushRegistered}
              onEnableNotifications={enableNotifications}
              onRegisterPush={enableNotifications}
              onSignOut={signOut}
            />
          )}
        </View>

        <View style={styles.tabBar}>
          {tabs.map((tab) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === tab }}
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={styles.tab}
            >
              <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelSelected]}>{tab}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function LoadingScreen({ label }) {
  return (
    <SafeAreaView style={[styles.safeArea, styles.loading]}>
      <ActivityIndicator color={COLORS.orange} size="large" />
      <Text style={styles.bodyText}>{label}</Text>
    </SafeAreaView>
  );
}

function StationsScreen(props) {
  const {
    providers, services, stations, providerFilter, serviceFilter, vehicleFilter,
    search, position, state, isConsumer, onProvider, onService, onVehicle,
    onSearch, onLocate, onBook, onDirections,
  } = props;
  const providerName = (provider) => provider.name ?? provider.displayName ?? provider.code;
  const region = position
    ? { ...position, latitudeDelta: 0.35, longitudeDelta: 0.35 }
    : DEFAULT_REGION;

  return (
    <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.eyebrow}>DISCOVER NEARBY</Text>
          <Text style={styles.pageTitle}>Energy stations</Text>
        </View>
        <Button title="Locate me" onPress={onLocate} compact secondary />
      </View>
      <TextInput
        accessibilityLabel="Search stations"
        onChangeText={onSearch}
        placeholder="Search station, company, or address"
        placeholderTextColor={COLORS.muted}
        style={styles.search}
        value={search}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip title="All companies" selected={!providerFilter} onPress={() => onProvider("")} />
        {providers.map((provider) => (
          <Chip
            key={provider.id ?? provider.code}
            title={providerName(provider)}
            selected={String(providerFilter) === String(provider.id ?? provider.code)}
            onPress={() => onProvider(String(provider.id ?? provider.code))}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip title="All services" selected={!serviceFilter} onPress={() => onService("")} />
        {services.map((service) => (
          <Chip
            key={service.category ?? service.id}
            title={service.label ?? service.name ?? service.category}
            selected={serviceFilter === serviceCode(service)}
            onPress={() => onService(serviceCode(service))}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {VEHICLE_OPTIONS.map((vehicle) => (
          <Chip
            key={vehicle.code}
            title={vehicle.label}
            selected={vehicleFilter === vehicle.code}
            onPress={() => onVehicle(vehicle.code)}
          />
        ))}
      </ScrollView>

      <View style={styles.mapFrame}>
        <MapView
          key={position ? `${position.latitude},${position.longitude}` : "india"}
          initialRegion={region}
          mapType={Platform.OS === "android" ? "none" : "standard"}
          pitchEnabled={false}
          rotateEnabled={false}
          style={styles.map}
          toolbarEnabled={false}
        >
          <UrlTile
            maximumZ={19}
            urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            zIndex={-1}
          />
          {position && <Marker coordinate={position} title="Your location" pinColor={COLORS.green} />}
          {stations.map((station) => {
            const point = stationPoint(station);
            return point
              ? <Marker key={station.id} coordinate={point} title={station.name} description={station.providerName} />
              : null;
          })}
        </MapView>
      </View>
      <Text style={styles.mapAttribution}>Map tiles © OpenStreetMap contributors</Text>
      {state.loading && <LoadingRow label="Loading stations…" />}
      {state.error ? <Text style={styles.errorText}>{state.error}</Text> : null}
      {!state.loading && !state.error && stations.length === 0 && (
        <EmptyState title="No matching stations" text="Try another company, service, or vehicle type." />
      )}
      {stations.map((station) => {
        const point = stationPoint(station);
        const distance = position && point ? `${distanceKm(position, point).toFixed(1)} km away` : null;
        return (
          <View key={station.id} style={styles.stationCard}>
            <View style={styles.stationTop}>
              <View style={styles.stationBadge}><Text style={styles.stationBadgeText}>{station.providerName?.slice(0, 1) ?? "C"}</Text></View>
              <View style={styles.stationTitleWrap}>
                <Text style={styles.stationName}>{station.name}</Text>
                <Text style={styles.stationMeta}>{station.providerName ?? "Energy partner"}{distance ? ` · ${distance}` : ""}</Text>
              </View>
              <Text style={[styles.availability, station.availability ? styles.available : styles.unavailable]}>
                {station.availability ? "Available" : "Unavailable"}
              </Text>
            </View>
            <Text style={styles.stationAddress}>{station.address}</Text>
            <Text style={styles.stationMeta}>{(station.services ?? []).join(" · ") || "Services not listed"} · {station.operatingHours ?? "Hours not provided"}</Text>
            <Text style={styles.price}>{formatPrice(station.pricePerUnit)} <Text style={styles.stationMeta}>per unit when provided</Text></Text>
            <View style={styles.actionRow}>
              <Button title="Directions" onPress={() => onDirections(station)} compact secondary />
              {isConsumer && (
                <Button
                  title="Request service"
                  disabled={!station.availability}
                  onPress={() => onBook(station)}
                  compact
                />
              )}
            </View>
            <Text style={styles.mockTag}>{station.integrationMode ?? "MOCK"} partner data</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

function ActivityScreen({ bookings, onExplore }) {
  return (
    <ScrollView contentContainerStyle={styles.screenContent}>
      <Text style={styles.eyebrow}>YOUR JOURNEY</Text>
      <Text style={styles.pageTitle}>Recent requests</Text>
      {!bookings.length && <EmptyState title="No requests yet" text="Your service requests will appear here." />}
      {bookings.map((booking) => (
        <View key={booking.id} style={styles.recordCard}>
          <View style={styles.recordTop}>
            <Text style={styles.stationName}>{booking.stationName ?? "Station"}</Text>
            <Text style={styles.status}>{String(booking.status ?? "—").replaceAll("_", " ")}</Text>
          </View>
          <Text style={styles.stationMeta}>{serviceLabel(booking.service)} · {booking.paymentStatus ?? "Not charged"}</Text>
          <Text style={styles.mockTag}>Mock service request · no payment collected</Text>
        </View>
      ))}
      <Button title="Find a station" onPress={onExplore} secondary />
    </ScrollView>
  );
}

function VehiclesScreen(props) {
  const {
    vehicles, vehicleType, vehicleMake, vehicleModel, vehicleRegistration,
    busy, onType, onMake, onModel, onRegistration, onAdd,
  } = props;
  return (
    <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.eyebrow}>CONSUMER PROFILE</Text>
      <Text style={styles.pageTitle}>My vehicles</Text>
      {vehicles.map((vehicle) => (
        <View key={vehicle.id} style={styles.recordCard}>
          <Text style={styles.stationName}>{vehicle.make} {vehicle.model}</Text>
          <Text style={styles.stationMeta}>{vehicle.vehicleType.replaceAll("_", " ")}{vehicle.registrationNumber ? ` · ${vehicle.registrationNumber}` : ""}</Text>
        </View>
      ))}
      {!vehicles.length && <EmptyState title="No vehicles added" text="Add a vehicle to help filter compatible services." />}
      <Text style={styles.sectionTitle}>Add a vehicle</Text>
      <View style={styles.chipWrap}>
        {VEHICLE_OPTIONS.map((vehicle) => (
          <Chip key={vehicle.code} title={vehicle.label} selected={vehicleType === vehicle.code} onPress={() => onType(vehicle.code)} />
        ))}
      </View>
      <Field label="Make" value={vehicleMake} onChangeText={onMake} placeholder="e.g. Honda" />
      <Field label="Model" value={vehicleModel} onChangeText={onModel} placeholder="e.g. Activa" />
      <Field label="Registration (optional)" value={vehicleRegistration} onChangeText={onRegistration} placeholder="e.g. KA01AB1234" />
      <Button title={busy ? "Saving…" : "Save vehicle"} onPress={onAdd} disabled={busy || !vehicleMake.trim() || !vehicleModel.trim()} />
    </ScrollView>
  );
}

function OperationsScreen(props) {
  const { user, dashboard, adminProviders, state, providerConfig, savingProvider, onRefresh, onAvailability, onProviderConfig, onSaveProvider } = props;
  const role = roleOf(user);
  const records = dashboard?.records ?? [];
  return (
    <ScrollView contentContainerStyle={styles.screenContent}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.eyebrow}>ROLE-RESTRICTED</Text>
          <Text style={styles.pageTitle}>{role === "OUTLET" ? "Outlet operations" : role === "INTERNAL" ? "Company operations" : "Platform admin"}</Text>
        </View>
        <Button title="Refresh" onPress={onRefresh} compact secondary />
      </View>
      {state.loading && <LoadingRow label="Loading operations…" />}
      {state.error ? <Text style={styles.errorText}>{state.error}</Text> : null}
      <View style={styles.statsGrid}>
        {Object.entries(dashboard?.stats ?? {}).map(([key, value]) => (
          <View key={key} style={styles.statCard}>
            <Text style={styles.statValue}>{String(value)}</Text>
            <Text style={styles.statLabel}>{key.replaceAll(/([A-Z])/g, " $1").replaceAll("_", " ")}</Text>
          </View>
        ))}
      </View>

      {role === "OUTLET" && records.map((station) => (
        <View key={station.id} style={styles.recordCard}>
          <Text style={styles.stationName}>{station.name}</Text>
          <Text style={styles.stationMeta}>{station.address}</Text>
          <Button
            title={station.availability ? "Mark unavailable" : "Mark available"}
            onPress={() => onAvailability(station)}
            compact
            secondary
          />
        </View>
      ))}

      {role === "INTERNAL" && records.map((record, index) => (
        <View key={record.id ?? index} style={styles.recordCard}>
          <Text style={styles.stationName}>{record.stationName ?? record.name ?? record.description ?? "Operations record"}</Text>
          <Text style={styles.stationMeta}>{record.service ?? record.providerName ?? record.status ?? "Read-only report"}</Text>
        </View>
      ))}

      {role === "SUPER_ADMIN" && (
        <>
          <Text style={styles.sectionTitle}>Provider integrations</Text>
          {adminProviders.map((provider) => {
            const config = providerConfig[provider.code] ?? {};
            return (
              <View key={provider.code} style={styles.recordCard}>
                <View style={styles.recordTop}>
                  <Text style={styles.stationName}>{provider.name}</Text>
                  <Text style={styles.mockTag}>MOCK</Text>
                </View>
                <Text style={styles.stationMeta}>{provider.code} · {provider.health ?? "Mock adapter"}</Text>
                <Field
                  label="Base URL (configuration only)"
                  value={config.baseUrl ?? provider.baseUrl ?? ""}
                  onChangeText={(baseUrl) => onProviderConfig({
                    ...providerConfig,
                    [provider.code]: { ...config, baseUrl },
                  })}
                  placeholder="Optional HTTPS partner endpoint"
                />
                <Button
                  title={savingProvider === provider.code ? "Saving…" : "Save mock configuration"}
                  onPress={() => onSaveProvider(provider)}
                  disabled={savingProvider === provider.code}
                  compact
                  secondary
                />
              </View>
            );
          })}
          <Text style={styles.disclaimer}>Real credentials are not accepted here. No provider has a live API connection.</Text>
        </>
      )}

      {!state.loading && role !== "SUPER_ADMIN" && records.length === 0 && (
        <EmptyState title="No assigned records" text="This role only sees records authorized by the backend." />
      )}
    </ScrollView>
  );
}

function ProfileScreen({ user, notificationEnabled, remotePushRegistered, onEnableNotifications, onRegisterPush, onSignOut }) {
  return (
    <ScrollView contentContainerStyle={styles.screenContent}>
      <Text style={styles.eyebrow}>ACCOUNT</Text>
      <Text style={styles.pageTitle}>Profile & settings</Text>
      <View style={styles.profileCard}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{(user.displayName ?? user.email ?? "U").slice(0, 1).toUpperCase()}</Text></View>
        <Text style={styles.stationName}>{user.displayName ?? user.name ?? "Call Fuel user"}</Text>
        <Text style={styles.stationMeta}>{user.email}</Text>
        <Text style={styles.roleLabel}>{roleOf(user).replaceAll("_", " ")}</Text>
      </View>
      <Text style={styles.sectionTitle}>Notifications</Text>
      <Text style={styles.bodyText}>Local booking updates can be shown on this device. Remote order-status pushes require an EAS project and configured FCM/APNs credentials.</Text>
      <Button
        title={!notificationEnabled ? "Enable notifications" : remotePushRegistered ? "Remote push registered" : "Register remote push"}
        onPress={notificationEnabled ? onRegisterPush : onEnableNotifications}
        disabled={remotePushRegistered}
        secondary
      />
      <View style={styles.spacer} />
      <Button title="Sign out" onPress={onSignOut} secondary />
      <Text style={styles.disclaimer}>Signing out clears the app's encrypted JWT session.</Text>
    </ScrollView>
  );
}

function EmptyState({ title, text }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.bodyText}>{text}</Text>
    </View>
  );
}

function LoadingRow({ label }) {
  return (
    <View style={styles.loadingRow}>
      <ActivityIndicator color={COLORS.orange} />
      <Text style={styles.stationMeta}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.paper },
  loading: { alignItems: "center", justifyContent: "center", gap: 12 },
  appShell: { flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" },
  authPage: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 32 },
  brandMark: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  brandGlyph: { color: COLORS.white, fontSize: 27, fontWeight: "800" },
  brand: { marginTop: 12, color: COLORS.ink, fontSize: 25, fontWeight: "900", letterSpacing: -1 },
  brandLight: { color: COLORS.green },
  eyebrow: { marginTop: 15, color: COLORS.orange, fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  heroTitle: { marginTop: 10, color: COLORS.ink, fontSize: 32, fontWeight: "900", letterSpacing: -1 },
  bodyText: { marginTop: 8, marginBottom: 8, color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  field: { marginTop: 12, marginBottom: 3 },
  fieldLabel: { marginBottom: 6, color: COLORS.muted, fontSize: 10, fontWeight: "800", letterSpacing: 0.6 },
  input: { minHeight: 48, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white, color: COLORS.ink, fontSize: 14 },
  button: { minHeight: 45, paddingHorizontal: 17, borderRadius: 12, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  buttonSecondary: { borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  buttonCompact: { minHeight: 36, paddingHorizontal: 12 },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.78 },
  buttonText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  buttonTextSecondary: { color: COLORS.ink },
  authSwitch: { marginTop: 16, color: COLORS.green, fontSize: 13, fontWeight: "700", textAlign: "center" },
  errorText: { marginVertical: 8, color: "#b42318", fontSize: 12, lineHeight: 17 },
  disclaimer: { marginTop: 14, color: COLORS.muted, fontSize: 10, lineHeight: 15, textAlign: "center" },
  header: { height: 54, flexDirection: "row", alignItems: "center", paddingHorizontal: 17, borderBottomWidth: 1, borderBottomColor: COLORS.line, gap: 8 },
  brandMarkSmall: { width: 27, height: 27, borderRadius: 9, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  brandGlyphSmall: { color: COLORS.white, fontSize: 19, fontWeight: "800" },
  headerBrand: { color: COLORS.ink, fontSize: 17, fontWeight: "900", letterSpacing: -0.5 },
  rolePill: { marginLeft: "auto", paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, backgroundColor: COLORS.greenLight },
  rolePillText: { color: COLORS.green, fontSize: 9, fontWeight: "800" },
  notice: { marginHorizontal: 14, marginTop: 8, padding: 10, borderRadius: 10, backgroundColor: COLORS.blue, flexDirection: "row", alignItems: "center" },
  noticeText: { flex: 1, color: COLORS.ink, fontSize: 11 },
  dismiss: { marginLeft: 8, color: COLORS.muted, fontSize: 18 },
  main: { flex: 1 },
  screenContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pageTitle: { marginTop: 3, marginBottom: 12, color: COLORS.ink, fontSize: 23, fontWeight: "900", letterSpacing: -0.7 },
  search: { height: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white, color: COLORS.ink, fontSize: 12 },
  chipRow: { paddingVertical: 8, paddingRight: 8, gap: 7 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginVertical: 5 },
  chip: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  chipSelected: { borderColor: COLORS.green, backgroundColor: COLORS.green },
  chipText: { color: COLORS.ink, fontSize: 10, fontWeight: "700" },
  chipTextSelected: { color: COLORS.white },
  mapFrame: { height: 220, marginTop: 4, overflow: "hidden", borderRadius: 16, backgroundColor: "#e5ede3" },
  map: { flex: 1 },
  mapAttribution: { marginTop: 4, marginBottom: 7, color: COLORS.muted, fontSize: 9, textAlign: "right" },
  stationCard: { marginBottom: 10, padding: 13, borderRadius: 14, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  stationTop: { flexDirection: "row", alignItems: "center", gap: 9 },
  stationBadge: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.orangeLight, alignItems: "center", justifyContent: "center" },
  stationBadgeText: { color: COLORS.orange, fontSize: 14, fontWeight: "900" },
  stationTitleWrap: { flex: 1 },
  stationName: { color: COLORS.ink, fontSize: 13, fontWeight: "800" },
  stationMeta: { marginTop: 4, color: COLORS.muted, fontSize: 10, lineHeight: 15 },
  availability: { fontSize: 9, fontWeight: "800" },
  available: { color: COLORS.green },
  unavailable: { color: "#b42318" },
  stationAddress: { marginTop: 10, color: COLORS.ink, fontSize: 11, lineHeight: 16 },
  price: { marginTop: 8, color: COLORS.green, fontSize: 13, fontWeight: "800" },
  actionRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 10 },
  mockTag: { marginTop: 8, color: COLORS.muted, fontSize: 9, fontWeight: "700" },
  tabBar: { minHeight: 57, flexDirection: "row", borderTopWidth: 1, borderTopColor: COLORS.line, backgroundColor: COLORS.white },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  tabLabel: { color: COLORS.muted, fontSize: 10, fontWeight: "700" },
  tabLabelSelected: { color: COLORS.orange },
  emptyState: { marginVertical: 15, padding: 16, borderRadius: 13, backgroundColor: COLORS.white, alignItems: "center" },
  emptyTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  recordCard: { marginTop: 10, padding: 13, borderRadius: 13, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  recordTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  status: { color: COLORS.green, fontSize: 9, fontWeight: "800" },
  sectionTitle: { marginTop: 18, marginBottom: 5, color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statCard: { minWidth: "30%", flexGrow: 1, padding: 12, borderRadius: 12, backgroundColor: COLORS.white },
  statValue: { color: COLORS.green, fontSize: 18, fontWeight: "900" },
  statLabel: { marginTop: 4, color: COLORS.muted, fontSize: 9, textTransform: "capitalize" },
  profileCard: { marginTop: 8, padding: 18, borderRadius: 15, backgroundColor: COLORS.white, alignItems: "center" },
  avatar: { width: 50, height: 50, marginBottom: 11, borderRadius: 18, backgroundColor: COLORS.orangeLight, alignItems: "center", justifyContent: "center" },
  avatarText: { color: COLORS.orange, fontSize: 20, fontWeight: "900" },
  roleLabel: { marginTop: 7, color: COLORS.green, fontSize: 10, fontWeight: "800" },
  spacer: { height: 15 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12 },
});
