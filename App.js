import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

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
};

const STATIONS = [
  { id: "station-1", name: "Shell Service Station", distance: "1.2 km", eta: "18–25 min", rating: "4.8", price: 102.9 },
  { id: "station-2", name: "IndianOil Fuel Point", distance: "2.4 km", eta: "25–35 min", rating: "4.6", price: 101.8 },
];

const FUEL_TYPES = [
  { name: "Petrol", grade: "Regular", price: 102.9 },
  { name: "Petrol", grade: "Premium", price: 112.4 },
  { name: "Diesel", grade: "Regular", price: 91.6 },
];

function Button({ children, onPress, secondary = false, disabled = false, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
        style,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{children}</Text>
    </Pressable>
  );
}

function SectionTitle({ children, action, onAction }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action ? <Text onPress={onAction} style={styles.textAction}>{action}</Text> : null}
    </View>
  );
}

function StationCard({ station, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.stationCard, selected && styles.stationCardSelected]}>
      <View style={styles.stationIcon}><Text style={styles.stationIconText}>F</Text></View>
      <View style={styles.stationDetails}>
        <Text style={styles.stationName}>{station.name}</Text>
        <Text style={styles.stationMeta}>{station.distance}  ·  ★ {station.rating}  ·  {station.eta}</Text>
        <Text style={styles.stationPrice}>₹{station.price.toFixed(2)} <Text style={styles.perLitre}>/ litre</Text></Text>
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

function TabBar({ active, onChange }) {
  const tabs = [
    { id: "home", icon: "⌂", label: "Home" },
    { id: "activity", icon: "◷", label: "Activity" },
    { id: "account", icon: "○", label: "Account" },
  ];
  return (
    <View style={styles.tabBar}>
      {tabs.map((tab) => (
        <Pressable key={tab.id} onPress={() => onChange(tab.id)} style={styles.tab}>
          <Text style={[styles.tabIcon, active === tab.id && styles.tabActive]}>{tab.icon}</Text>
          <Text style={[styles.tabLabel, active === tab.id && styles.tabActive]}>{tab.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function SignInScreen({ onSignIn }) {
  const [phone, setPhone] = useState("");
  const valid = phone.replace(/\D/g, "").length === 10;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.loginContainer}
      >
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>↗</Text></View>
          <Text style={styles.brandName}>call fuel</Text>
        </View>
        <View style={styles.loginHero}>
          <Text style={styles.heroEyebrow}>FUEL, RIGHT WHERE YOU ARE</Text>
          <Text style={styles.loginTitle}>A little help{"\n"}for the road.</Text>
          <Text style={styles.loginCopy}>Get fuel brought to you by a nearby station. No detours, no stress.</Text>
          <View style={styles.heroIllustration}>
            <View style={styles.roadLine} />
            <View style={styles.pumpCircle}><Text style={styles.pumpEmoji}>⛽</Text></View>
            <View style={styles.heroPin}><Text style={styles.heroPinText}>YOU</Text></View>
            <Text style={styles.heroRoute}>NEARBY · ON THE WAY</Text>
          </View>
        </View>
        <View style={styles.loginForm}>
          <Text style={styles.fieldLabel}>YOUR MOBILE NUMBER</Text>
          <View style={styles.phoneInputWrap}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              accessibilityLabel="Mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              onChangeText={(text) => setPhone(text.replace(/\D/g, ""))}
              placeholder="10-digit mobile number"
              placeholderTextColor="#a0a7a1"
              style={styles.phoneInput}
              value={phone}
            />
          </View>
          <Button disabled={!valid} onPress={() => onSignIn(phone)}>Continue</Button>
          <Text style={styles.demoNote}>Demo sign-in — any 10-digit number works.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function HomeScreen({ onBook, currentOrder, onTrack }) {
  return (
    <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.homeTop}>
        <View>
          <Text style={styles.greeting}>Good morning,</Text>
          <Text style={styles.homeTitle}>Need a fuel-up?</Text>
        </View>
        <View style={styles.avatar}><Text style={styles.avatarText}>S</Text></View>
      </View>
      <View style={styles.locationBar}>
        <Text style={styles.locationPin}>⌖</Text>
        <View style={styles.locationText}>
          <Text style={styles.fieldLabel}>DELIVERING TO</Text>
          <Text style={styles.locationValue}>Current location</Text>
        </View>
        <Text style={styles.locationEdit}>Change</Text>
      </View>
      <View style={styles.mapCard}>
        <View style={styles.mapRoadOne} />
        <View style={styles.mapRoadTwo} />
        <View style={styles.mapRoadThree} />
        <View style={styles.mapBlockOne} />
        <View style={styles.mapBlockTwo} />
        <View style={styles.mapBlockThree} />
        <View style={styles.mapUserPin}><Text style={styles.mapUserDot}>●</Text></View>
        <View style={styles.mapStationPin}><Text style={styles.mapPinText}>F</Text></View>
        <View style={styles.mapTag}><Text style={styles.mapTagText}>2 stations nearby</Text></View>
        <Text style={styles.mapCaption}>Your area · demo map</Text>
      </View>
      <View style={styles.quickCard}>
        <View style={styles.quickIcon}><Text style={styles.quickIconText}>↗</Text></View>
        <View style={styles.quickCopy}>
          <Text style={styles.quickTitle}>Running low?</Text>
          <Text style={styles.quickSubtitle}>We'll bring fuel to your location.</Text>
        </View>
        <Text style={styles.quickArrow}>›</Text>
      </View>
      {currentOrder ? (
        <Pressable onPress={onTrack} style={styles.activeOrderCard}>
          <View style={styles.activeOrderTop}>
            <Text style={styles.activeOrderLabel}>YOUR LATEST ORDER</Text>
            <Text style={styles.liveBadge}>{currentOrder.status === "delivered" ? "DELIVERED" : "IN PROGRESS"}</Text>
          </View>
          <Text style={styles.activeOrderTitle}>{currentOrder.fuel.grade} {currentOrder.fuel.name} · {currentOrder.litres} L</Text>
          <Text style={styles.activeOrderSub}>{currentOrder.station.name}  ·  {currentOrder.statusLabel}</Text>
          <Text style={styles.orderLink}>View order  →</Text>
        </Pressable>
      ) : null}
      <SectionTitle action="See all" onAction={onTrack}>Nearby stations</SectionTitle>
      {STATIONS.map((station, index) => (
        <View key={station.id} style={styles.nearbyStation}>
          <View style={[styles.stationIcon, index === 1 && styles.stationIconBlue]}>
            <Text style={styles.stationIconText}>{index === 0 ? "S" : "I"}</Text>
          </View>
          <View style={styles.stationDetails}>
            <Text style={styles.stationName}>{station.name}</Text>
            <Text style={styles.stationMeta}>{station.distance}  ·  ★ {station.rating}</Text>
          </View>
          <Text style={styles.etaText}>{station.eta}</Text>
        </View>
      ))}
      <Button onPress={onBook} style={styles.bookButton}>Request fuel</Button>
      <Text style={styles.finePrint}>Stations shown are sample listings for the demo.</Text>
    </ScrollView>
  );
}

function BookingScreen({ onBack, onPlaceOrder }) {
  const [fuelIndex, setFuelIndex] = useState(0);
  const [litres, setLitres] = useState(5);
  const [stationId, setStationId] = useState(STATIONS[0].id);
  const fuel = FUEL_TYPES[fuelIndex];
  const station = STATIONS.find((item) => item.id === stationId) || STATIONS[0];
  const total = Math.round(fuel.price * litres * 100) / 100;

  return (
    <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.pageHeader}>
        <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backArrow}>‹</Text></Pressable>
        <Text style={styles.pageTitle}>Request fuel</Text>
        <View style={styles.headerSpacer} />
      </View>
      <Text style={styles.stepLabel}>01  /  FUEL & QUANTITY</Text>
      <Text style={styles.bookingHeading}>What do you need?</Text>
      <View style={styles.fuelOptions}>
        {FUEL_TYPES.map((option, index) => (
          <Pressable
            key={`${option.name}-${option.grade}`}
            onPress={() => setFuelIndex(index)}
            style={[styles.fuelOption, fuelIndex === index && styles.fuelOptionSelected]}
          >
            <Text style={styles.fuelOptionIcon}>{option.name === "Diesel" ? "◉" : "◌"}</Text>
            <Text style={styles.fuelOptionName}>{option.name}</Text>
            <Text style={styles.fuelOptionGrade}>{option.grade}</Text>
            <Text style={styles.fuelOptionPrice}>₹{option.price.toFixed(1)} / L</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.quantityCard}>
        <View>
          <Text style={styles.sectionTitle}>How much fuel?</Text>
          <Text style={styles.quantityHint}>Choose between 1 and 20 litres</Text>
        </View>
        <View style={styles.stepper}>
          <Pressable accessibilityLabel="Reduce quantity" onPress={() => setLitres(Math.max(1, litres - 1))} style={styles.stepperButton}>
            <Text style={styles.stepperText}>−</Text>
          </Pressable>
          <Text style={styles.litreCount}>{litres}<Text style={styles.litreUnit}> L</Text></Text>
          <Pressable accessibilityLabel="Increase quantity" onPress={() => setLitres(Math.min(20, litres + 1))} style={styles.stepperButton}>
            <Text style={styles.stepperText}>+</Text>
          </Pressable>
        </View>
      </View>
      <SectionTitle>Choose a nearby station</SectionTitle>
      <Text style={styles.sectionHint}>Demo stations · availability is not live</Text>
      {STATIONS.map((item) => (
        <StationCard key={item.id} station={item} selected={stationId === item.id} onPress={() => setStationId(item.id)} />
      ))}
      <View style={styles.deliveryNote}>
        <Text style={styles.deliveryNoteIcon}>⌖</Text>
        <View style={styles.deliveryNoteCopy}>
          <Text style={styles.deliveryNoteTitle}>Deliver to current location</Text>
          <Text style={styles.deliveryNoteText}>Location sharing isn't connected in this demo.</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </View>
      <View style={styles.totalRow}>
        <View><Text style={styles.totalLabel}>ESTIMATED TOTAL</Text><Text style={styles.totalNote}>Includes sample fuel price</Text></View>
        <Text style={styles.totalAmount}>₹{total.toFixed(2)}</Text>
      </View>
      <Button onPress={() => onPlaceOrder({ fuel, litres, station, total })}>Place demo order</Button>
      <Text style={styles.finePrint}>No payment is collected. Prices and stations are examples only.</Text>
    </ScrollView>
  );
}

function OrderScreen({ order, onPay, onAdvance, onBack }) {
  const paid = order.payment === "paid";
  const delivered = order.status === "delivered";
  const steps = [
    { title: "Order placed", done: true, detail: "Your request has been sent to the station" },
    { title: "Station accepted", done: true, detail: `${order.station.name} · delivery partner assigned` },
    { title: "On the way", done: order.status === "on-the-way" || delivered, detail: order.rider.name },
    { title: "Fuel delivered", done: delivered, detail: delivered ? "Your demo order is complete" : "Waiting for delivery" },
  ];

  return (
    <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.pageHeader}>
        <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backArrow}>‹</Text></Pressable>
        <Text style={styles.pageTitle}>Order details</Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.orderHero}>
        <View style={styles.orderHeroIcon}><Text style={styles.orderHeroGlyph}>{delivered ? "✓" : "↗"}</Text></View>
        <Text style={styles.orderHeroTitle}>{delivered ? "Fuel delivered!" : "Your station is on it"}</Text>
        <Text style={styles.orderHeroSub}>{delivered ? "Thanks for trying Call Fuel." : "A delivery partner has been assigned to your order."}</Text>
        <View style={styles.orderCode}><Text style={styles.orderCodeText}>DEMO ORDER  ·  CF-2048</Text></View>
      </View>
      <View style={styles.trackingCard}>
        {steps.map((step, index) => (
          <View key={step.title} style={styles.timelineRow}>
            <View style={styles.timelineRail}>
              <View style={[styles.timelineDot, step.done && styles.timelineDotDone]}>{step.done ? <Text style={styles.timelineCheck}>✓</Text> : null}</View>
              {index < steps.length - 1 ? <View style={[styles.timelineLine, step.done && styles.timelineLineDone]} /> : null}
            </View>
            <View style={styles.timelineCopy}>
              <Text style={[styles.timelineTitle, step.done && styles.timelineTitleDone]}>{step.title}</Text>
              <Text style={styles.timelineDetail}>{step.detail}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.riderCard}>
        <View style={styles.riderAvatar}><Text style={styles.riderAvatarText}>R</Text></View>
        <View style={styles.riderCopy}>
          <Text style={styles.fieldLabel}>YOUR DELIVERY PARTNER</Text>
          <Text style={styles.riderName}>{order.rider.name}</Text>
          <Text style={styles.riderMeta}>Assigned by {order.station.name}</Text>
        </View>
        <View style={styles.riderEta}><Text style={styles.riderEtaText}>{delivered ? "Done" : order.station.eta}</Text></View>
      </View>
      <View style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Order summary</Text>
        <View style={styles.summaryRow}><Text style={styles.summaryKey}>{order.fuel.grade} {order.fuel.name} · {order.litres} L</Text><Text style={styles.summaryValue}>₹{order.total.toFixed(2)}</Text></View>
        <View style={styles.summaryRow}><Text style={styles.summaryKey}>Station</Text><Text style={styles.summaryValue}>{order.station.name}</Text></View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryRow}><Text style={styles.summaryKey}>Online payment · demo</Text><Text style={[styles.paymentStatus, paid && styles.paymentPaid]}>{paid ? "PAID (DEMO)" : "NOT PAID"}</Text></View>
      </View>
      {!paid ? (
        <Button onPress={onPay}>Pay ₹{order.total.toFixed(2)} online · demo</Button>
      ) : null}
      {paid && !delivered ? (
        <Button onPress={onAdvance} secondary>Demo: mark as delivered</Button>
      ) : null}
      <Text style={styles.finePrint}>Demo flow only — no real payment or delivery is triggered.</Text>
    </ScrollView>
  );
}

function ActivityScreen({ order, onTrack, onBook }) {
  return (
    <View style={styles.screenContent}>
      <Text style={styles.activityEyebrow}>YOUR JOURNEY</Text>
      <Text style={styles.pageTitleLarge}>Activity</Text>
      {order ? (
        <Pressable onPress={onTrack} style={styles.activityCard}>
          <View style={styles.activityCardTop}>
            <Text style={styles.activeOrderLabel}>DEMO ORDER · CF-2048</Text>
            <Text style={styles.liveBadge}>{order.status === "delivered" ? "DELIVERED" : "IN PROGRESS"}</Text>
          </View>
          <Text style={styles.activityTitle}>{order.fuel.grade} {order.fuel.name} · {order.litres} L</Text>
          <Text style={styles.stationMeta}>{order.station.name}  ·  ₹{order.total.toFixed(2)}</Text>
          <Text style={styles.orderLink}>Track order  →</Text>
        </Pressable>
      ) : (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>◷</Text></View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptyCopy}>Your fuel requests and delivery updates will show up here.</Text>
          <Button onPress={onBook} style={styles.emptyButton}>Request fuel</Button>
        </View>
      )}
    </View>
  );
}

function AccountScreen({ phone, onSignOut }) {
  return (
    <View style={styles.screenContent}>
      <Text style={styles.activityEyebrow}>YOUR DETAILS</Text>
      <Text style={styles.pageTitleLarge}>Account</Text>
      <View style={styles.accountCard}>
        <View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>S</Text></View>
        <View><Text style={styles.riderName}>Call Fuel customer</Text><Text style={styles.stationMeta}>+91 {phone}</Text></View>
      </View>
      <View style={styles.accountInfo}>
        <Text style={styles.fieldLabel}>ABOUT THIS DEMO</Text>
        <Text style={styles.accountBody}>Your account and preferences are stored only for this session. This prototype does not connect to a sign-in service.</Text>
      </View>
      <Button secondary onPress={onSignOut}>Sign out</Button>
    </View>
  );
}

export default function App() {
  const [phone, setPhone] = useState("");
  const [screen, setScreen] = useState("home");
  const [order, setOrder] = useState(null);
  const [signedIn, setSignedIn] = useState(false);

  const orderActions = useMemo(() => ({
    place: (details) => {
      setOrder({
        ...details,
        status: "accepted",
        statusLabel: "Station accepted · rider assigned",
        payment: "pending",
        rider: { name: "Ravi Kumar" },
      });
      setScreen("order");
    },
    pay: () => setOrder((current) => ({ ...current, payment: "paid" })),
    advance: () => setOrder((current) => ({
      ...current,
      status: current.status === "accepted" ? "on-the-way" : "delivered",
      statusLabel: current.status === "accepted" ? "Rider is on the way" : "Fuel delivered",
    })),
  }), []);

  if (!signedIn) {
    return <SignInScreen onSignIn={(value) => { setPhone(value); setSignedIn(true); }} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.paper} />
      <View style={styles.appShell}>
        <View style={styles.brandRowSmall}>
          <View style={styles.brandMarkSmall}><Text style={styles.brandMarkTextSmall}>↗</Text></View>
          <Text style={styles.brandNameSmall}>call fuel</Text>
          <View style={styles.demoPill}><Text style={styles.demoPillText}>DEMO</Text></View>
        </View>
        <View style={styles.mainContent}>
          {screen === "home" ? <HomeScreen currentOrder={order} onBook={() => setScreen("booking")} onTrack={() => setScreen("order")} /> : null}
          {screen === "booking" ? <BookingScreen onBack={() => setScreen("home")} onPlaceOrder={orderActions.place} /> : null}
          {screen === "order" && order ? <OrderScreen order={order} onPay={orderActions.pay} onAdvance={orderActions.advance} onBack={() => setScreen("home")} /> : null}
          {screen === "activity" ? <ActivityScreen order={order} onTrack={() => setScreen("order")} onBook={() => setScreen("booking")} /> : null}
          {screen === "account" ? <AccountScreen phone={phone} onSignOut={() => { setSignedIn(false); setScreen("home"); }} /> : null}
        </View>
        {["home", "activity", "account"].includes(screen) ? <TabBar active={screen} onChange={setScreen} /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.paper },
  appShell: { flex: 1, width: "100%", maxWidth: 620, alignSelf: "center" },
  mainContent: { flex: 1 },
  loginContainer: { flex: 1, width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 24, paddingTop: 16 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandMark: { width: 34, height: 34, borderRadius: 12, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: COLORS.white, fontSize: 24, lineHeight: 28, fontWeight: "800" },
  brandName: { color: COLORS.ink, fontSize: 19, fontWeight: "800", letterSpacing: -0.5 },
  brandRowSmall: { height: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: 22, gap: 8 },
  brandMarkSmall: { width: 27, height: 27, borderRadius: 9, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  brandMarkTextSmall: { color: COLORS.white, fontSize: 20, fontWeight: "800", lineHeight: 23 },
  brandNameSmall: { color: COLORS.ink, fontSize: 17, fontWeight: "800", letterSpacing: -0.4 },
  demoPill: { marginLeft: 2, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: COLORS.orangeLight },
  demoPillText: { color: COLORS.orange, fontSize: 9, fontWeight: "800", letterSpacing: 0.6 },
  loginHero: { marginTop: 48 },
  heroEyebrow: { color: COLORS.orange, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  loginTitle: { marginTop: 10, color: COLORS.ink, fontSize: 42, fontWeight: "800", letterSpacing: -1.7, lineHeight: 47 },
  loginCopy: { marginTop: 12, maxWidth: 310, color: COLORS.muted, fontSize: 15, lineHeight: 23 },
  heroIllustration: { height: 148, marginTop: 22, borderRadius: 22, overflow: "hidden", backgroundColor: "#e7eee6", justifyContent: "center" },
  roadLine: { position: "absolute", left: -20, right: -20, top: 76, height: 5, backgroundColor: "#c5d3c4", transform: [{ rotate: "-12deg" }] },
  pumpCircle: { position: "absolute", left: "27%", top: 34, width: 68, height: 68, borderRadius: 34, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  pumpEmoji: { fontSize: 30 },
  heroPin: { position: "absolute", left: "64%", top: 55, width: 56, height: 34, borderRadius: 17, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  heroPinText: { color: COLORS.white, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  heroRoute: { position: "absolute", right: 16, bottom: 13, color: COLORS.green, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  loginForm: { marginTop: 27 },
  fieldLabel: { color: COLORS.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  phoneInputWrap: { height: 54, flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 13, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white },
  countryCode: { paddingRight: 13, borderRightWidth: 1, borderRightColor: COLORS.line, color: COLORS.ink, fontSize: 15, fontWeight: "700" },
  phoneInput: { flex: 1, paddingLeft: 12, color: COLORS.ink, fontSize: 15, outlineStyle: "none" },
  button: { minHeight: 53, paddingHorizontal: 18, borderRadius: 13, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  buttonSecondary: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  buttonDisabled: { opacity: 0.45 },
  buttonPressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  buttonText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  buttonTextSecondary: { color: COLORS.ink },
  demoNote: { marginTop: 12, color: COLORS.muted, fontSize: 11, textAlign: "center" },
  screenContent: { paddingHorizontal: 20, paddingTop: 11, paddingBottom: 26 },
  homeTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, marginBottom: 17 },
  greeting: { color: COLORS.muted, fontSize: 13 },
  homeTitle: { marginTop: 3, color: COLORS.ink, fontSize: 25, fontWeight: "800", letterSpacing: -0.7 },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: "#fbe0d4", alignItems: "center", justifyContent: "center" },
  avatarText: { color: COLORS.orange, fontSize: 17, fontWeight: "800" },
  locationBar: { flexDirection: "row", alignItems: "center", padding: 13, borderRadius: 14, backgroundColor: COLORS.white },
  locationPin: { marginRight: 10, color: COLORS.orange, fontSize: 23, fontWeight: "700" },
  locationText: { flex: 1 },
  locationValue: { marginTop: 3, color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  locationEdit: { color: COLORS.green, fontSize: 11, fontWeight: "800" },
  mapCard: { height: 157, marginTop: 12, borderRadius: 17, overflow: "hidden", backgroundColor: "#e5ede3" },
  mapRoadOne: { position: "absolute", left: -50, right: -50, top: 76, height: 17, backgroundColor: "#fbfaf6", transform: [{ rotate: "-17deg" }] },
  mapRoadTwo: { position: "absolute", left: "44%", top: -40, width: 15, height: 250, backgroundColor: "#fbfaf6", transform: [{ rotate: "24deg" }] },
  mapRoadThree: { position: "absolute", left: "7%", top: 35, width: 245, height: 11, backgroundColor: "#f7f6f1", transform: [{ rotate: "31deg" }] },
  mapBlockOne: { position: "absolute", left: 18, top: 16, width: 54, height: 35, borderRadius: 8, backgroundColor: "#d8e5d7" },
  mapBlockTwo: { position: "absolute", right: 25, top: 16, width: 63, height: 34, borderRadius: 8, backgroundColor: "#d8e5d7" },
  mapBlockThree: { position: "absolute", left: "58%", bottom: 17, width: 68, height: 25, borderRadius: 8, backgroundColor: "#d8e5d7" },
  mapUserPin: { position: "absolute", left: "44%", top: 64, width: 23, height: 23, borderRadius: 12, borderWidth: 4, borderColor: COLORS.white, backgroundColor: "#68a0f4", alignItems: "center", justifyContent: "center" },
  mapUserDot: { color: COLORS.white, fontSize: 8 },
  mapStationPin: { position: "absolute", left: "67%", top: 36, width: 27, height: 27, borderRadius: 10, backgroundColor: COLORS.orange, alignItems: "center", justifyContent: "center" },
  mapPinText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  mapTag: { position: "absolute", right: 11, bottom: 35, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, backgroundColor: COLORS.white },
  mapTagText: { color: COLORS.ink, fontSize: 9, fontWeight: "700" },
  mapCaption: { position: "absolute", left: 12, bottom: 11, color: COLORS.muted, fontSize: 9, fontWeight: "700" },
  quickCard: { flexDirection: "row", alignItems: "center", marginTop: 12, padding: 14, borderRadius: 15, backgroundColor: COLORS.green },
  quickIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.17)", alignItems: "center", justifyContent: "center" },
  quickIconText: { color: COLORS.white, fontSize: 24, fontWeight: "800" },
  quickCopy: { flex: 1, marginLeft: 12 },
  quickTitle: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  quickSubtitle: { marginTop: 3, color: "#d6e8dc", fontSize: 11 },
  quickArrow: { color: COLORS.white, fontSize: 28, fontWeight: "300" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 21, marginBottom: 10 },
  sectionTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  textAction: { color: COLORS.green, fontSize: 11, fontWeight: "800" },
  nearbyStation: { flexDirection: "row", alignItems: "center", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  stationIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: "#fff0e9", alignItems: "center", justifyContent: "center" },
  stationIconBlue: { backgroundColor: "#e8eefb" },
  stationIconText: { color: COLORS.orange, fontSize: 15, fontWeight: "800" },
  stationDetails: { flex: 1, marginLeft: 11 },
  stationName: { color: COLORS.ink, fontSize: 12, fontWeight: "800" },
  stationMeta: { marginTop: 4, color: COLORS.muted, fontSize: 10 },
  etaText: { color: COLORS.green, fontSize: 10, fontWeight: "800" },
  bookButton: { marginTop: 18 },
  finePrint: { marginTop: 10, marginBottom: 4, color: COLORS.muted, fontSize: 10, lineHeight: 15, textAlign: "center" },
  activeOrderCard: { marginTop: 13, padding: 14, borderRadius: 15, backgroundColor: COLORS.white, borderWidth: 1, borderColor: "#f4d5c7" },
  activeOrderTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  activeOrderLabel: { color: COLORS.muted, fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  liveBadge: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 6, backgroundColor: COLORS.greenLight, color: COLORS.green, fontSize: 8, fontWeight: "800" },
  activeOrderTitle: { marginTop: 9, color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  activeOrderSub: { marginTop: 4, color: COLORS.muted, fontSize: 10 },
  orderLink: { marginTop: 10, color: COLORS.orange, fontSize: 11, fontWeight: "800" },
  tabBar: { flexDirection: "row", height: 66, borderTopWidth: 1, borderTopColor: COLORS.line, backgroundColor: COLORS.white, paddingBottom: Platform.OS === "ios" ? 6 : 0 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabIcon: { color: "#9da59f", fontSize: 19, lineHeight: 22 },
  tabLabel: { color: "#9da59f", fontSize: 9, fontWeight: "700" },
  tabActive: { color: COLORS.orange },
  pageHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  backButton: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  backArrow: { marginTop: -4, color: COLORS.ink, fontSize: 30, lineHeight: 34 },
  pageTitle: { color: COLORS.ink, fontSize: 16, fontWeight: "800" },
  headerSpacer: { width: 35 },
  stepLabel: { color: COLORS.orange, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  bookingHeading: { marginTop: 5, marginBottom: 13, color: COLORS.ink, fontSize: 23, fontWeight: "800", letterSpacing: -0.5 },
  fuelOptions: { flexDirection: "row", gap: 8 },
  fuelOption: { flex: 1, minHeight: 112, padding: 10, borderWidth: 1, borderColor: COLORS.line, borderRadius: 13, backgroundColor: COLORS.white },
  fuelOptionSelected: { borderColor: COLORS.orange, backgroundColor: "#fff8f4" },
  fuelOptionIcon: { color: COLORS.orange, fontSize: 18 },
  fuelOptionName: { marginTop: 5, color: COLORS.ink, fontSize: 12, fontWeight: "800" },
  fuelOptionGrade: { marginTop: 2, color: COLORS.muted, fontSize: 9 },
  fuelOptionPrice: { marginTop: 7, color: COLORS.green, fontSize: 9, fontWeight: "800" },
  quantityCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14, padding: 14, borderRadius: 14, backgroundColor: COLORS.white },
  quantityHint: { marginTop: 4, color: COLORS.muted, fontSize: 10 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepperButton: { width: 30, height: 30, borderRadius: 10, backgroundColor: COLORS.paper, alignItems: "center", justifyContent: "center" },
  stepperText: { color: COLORS.ink, fontSize: 20, fontWeight: "600", lineHeight: 23 },
  litreCount: { minWidth: 30, color: COLORS.ink, fontSize: 18, fontWeight: "800", textAlign: "center" },
  litreUnit: { color: COLORS.muted, fontSize: 11, fontWeight: "600" },
  sectionHint: { marginTop: -5, marginBottom: 8, color: COLORS.muted, fontSize: 10 },
  stationCard: { flexDirection: "row", alignItems: "center", marginBottom: 8, padding: 12, borderWidth: 1, borderColor: COLORS.line, borderRadius: 13, backgroundColor: COLORS.white },
  stationCardSelected: { borderColor: COLORS.green, backgroundColor: "#f7fbf8" },
  stationPrice: { marginTop: 6, color: COLORS.green, fontSize: 11, fontWeight: "800" },
  perLitre: { color: COLORS.muted, fontSize: 9, fontWeight: "500" },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: "#c9ceca", alignItems: "center", justifyContent: "center" },
  radioSelected: { borderColor: COLORS.green },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.green },
  deliveryNote: { flexDirection: "row", alignItems: "center", marginTop: 5, padding: 13, borderRadius: 13, backgroundColor: COLORS.white },
  deliveryNoteIcon: { color: COLORS.orange, fontSize: 22, marginRight: 10 },
  deliveryNoteCopy: { flex: 1 },
  deliveryNoteTitle: { color: COLORS.ink, fontSize: 11, fontWeight: "800" },
  deliveryNoteText: { marginTop: 4, color: COLORS.muted, fontSize: 9 },
  chevron: { color: COLORS.muted, fontSize: 22 },
  totalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, marginBottom: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: COLORS.line },
  totalLabel: { color: COLORS.muted, fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  totalNote: { marginTop: 3, color: COLORS.muted, fontSize: 9 },
  totalAmount: { color: COLORS.ink, fontSize: 21, fontWeight: "800" },
  orderHero: { alignItems: "center", marginBottom: 16, paddingVertical: 18, paddingHorizontal: 16, borderRadius: 18, backgroundColor: COLORS.white },
  orderHeroIcon: { width: 53, height: 53, borderRadius: 19, backgroundColor: COLORS.greenLight, alignItems: "center", justifyContent: "center" },
  orderHeroGlyph: { color: COLORS.green, fontSize: 25, fontWeight: "800" },
  orderHeroTitle: { marginTop: 11, color: COLORS.ink, fontSize: 20, fontWeight: "800", letterSpacing: -0.4 },
  orderHeroSub: { marginTop: 6, color: COLORS.muted, fontSize: 11, textAlign: "center" },
  orderCode: { marginTop: 13, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7, backgroundColor: COLORS.paper },
  orderCodeText: { color: COLORS.muted, fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  trackingCard: { paddingHorizontal: 14, paddingVertical: 13, borderRadius: 15, backgroundColor: COLORS.white },
  timelineRow: { flexDirection: "row", minHeight: 48 },
  timelineRail: { width: 25, alignItems: "center" },
  timelineDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: "#d5dad6", backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  timelineDotDone: { borderColor: COLORS.green, backgroundColor: COLORS.green },
  timelineCheck: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
  timelineLine: { flex: 1, width: 1, backgroundColor: COLORS.line },
  timelineLineDone: { backgroundColor: "#9cc9ab" },
  timelineCopy: { flex: 1, paddingLeft: 8, paddingTop: 1, paddingBottom: 9 },
  timelineTitle: { color: COLORS.muted, fontSize: 11, fontWeight: "700" },
  timelineTitleDone: { color: COLORS.ink },
  timelineDetail: { marginTop: 3, color: COLORS.muted, fontSize: 9 },
  riderCard: { flexDirection: "row", alignItems: "center", marginTop: 11, padding: 13, borderRadius: 15, backgroundColor: COLORS.white },
  riderAvatar: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#e6eef7", alignItems: "center", justifyContent: "center" },
  riderAvatarText: { color: "#5577a2", fontSize: 16, fontWeight: "800" },
  riderCopy: { flex: 1, marginLeft: 10 },
  riderName: { marginTop: 4, color: COLORS.ink, fontSize: 12, fontWeight: "800" },
  riderMeta: { marginTop: 3, color: COLORS.muted, fontSize: 9 },
  riderEta: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.greenLight },
  riderEtaText: { color: COLORS.green, fontSize: 9, fontWeight: "800" },
  summaryCard: { marginTop: 11, marginBottom: 14, padding: 14, borderRadius: 15, backgroundColor: COLORS.white },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  summaryKey: { color: COLORS.muted, fontSize: 10 },
  summaryValue: { maxWidth: "55%", color: COLORS.ink, fontSize: 10, fontWeight: "700", textAlign: "right" },
  summaryDivider: { height: 1, marginTop: 12, backgroundColor: COLORS.line },
  paymentStatus: { color: COLORS.orange, fontSize: 9, fontWeight: "800" },
  paymentPaid: { color: COLORS.green },
  activityEyebrow: { marginTop: 10, color: COLORS.orange, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  pageTitleLarge: { marginTop: 5, marginBottom: 19, color: COLORS.ink, fontSize: 28, fontWeight: "800", letterSpacing: -0.8 },
  activityCard: { padding: 15, borderRadius: 15, backgroundColor: COLORS.white },
  activityCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  activityTitle: { marginTop: 13, color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  emptyState: { flex: 1, minHeight: 350, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  emptyIcon: { width: 62, height: 62, borderRadius: 22, backgroundColor: COLORS.orangeLight, alignItems: "center", justifyContent: "center" },
  emptyIconText: { color: COLORS.orange, fontSize: 30 },
  emptyTitle: { marginTop: 15, color: COLORS.ink, fontSize: 17, fontWeight: "800" },
  emptyCopy: { marginTop: 7, color: COLORS.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  emptyButton: { alignSelf: "stretch", marginTop: 20 },
  accountCard: { flexDirection: "row", alignItems: "center", padding: 15, borderRadius: 15, backgroundColor: COLORS.white },
  accountAvatar: { width: 45, height: 45, marginRight: 12, borderRadius: 16, backgroundColor: "#fbe0d4", alignItems: "center", justifyContent: "center" },
  accountAvatarText: { color: COLORS.orange, fontSize: 19, fontWeight: "800" },
  accountInfo: { marginTop: 14, marginBottom: 18, padding: 15, borderRadius: 15, backgroundColor: COLORS.white },
  accountBody: { marginTop: 8, color: COLORS.muted, fontSize: 11, lineHeight: 18 },
});
