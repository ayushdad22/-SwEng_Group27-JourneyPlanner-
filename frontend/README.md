# Realtime Transport App frontend

This is an [Expo](https://expo.dev) project which manages react native cross platform builds.

Dependencies and development environment are managed with [devenv](https://devenv.sh/)

## Development

1. Start the app

   ```bash
    devenv up
   ```

2. Run the app in android emulator (requires `devenv shell`)
   
   ```bash
   bun run android
   ```


In the output, you'll find options to open the app in a

- [Development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Production

Produce a production build with:

- `devenv build` -> Builds the production version of the html webpage and returns the nix store path to the build

