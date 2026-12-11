# Call Fuel

Call Fuel is an Expo + React Native starter for requesting roadside fuel delivery. It is designed to run on iOS, Android, and the web.

## Run locally

```sh
npm install
npm start
```

Use the Expo CLI to open the app on an iOS simulator, Android emulator, or a device. Run `npm run web` to launch the web version.

## Demo flow

- Sign in with any 10-digit phone number.
- Choose a fuel type, quantity, and nearby demo station.
- Place an order to see station acceptance and an assigned delivery partner.
- Use the clearly marked demo payment and delivery controls to explore order tracking.

The app is a frontend prototype. Authentication, station discovery/availability, order dispatch, location services, and payment processing are not connected to production services. Do not enter real payment details. Integrate a compliant payment provider and backend before accepting orders.
