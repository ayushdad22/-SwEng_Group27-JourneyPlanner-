{
  bun2nix,
  curl,
  bun,
  rsync,
  nodejs,
  vips,
  openjdk17_headless,
  android-tools,
  android-pkgs,
  gradle,
  ...
}:
bun2nix.mkBunDerivation {
  name = "frontend-android";
  version = "1.0.0";

  src = ./.;

  bunNix = ./bun.nix;

  nativeBuildInputs = [
    curl
    bun
    rsync
    vips
    openjdk17_headless
    android-tools 
    gradle
  ];

  # Expo must be invoked with node only
  buildPhase = ''
    HOME_GRADLE_TMP="$(mktemp -d)"
    export GRADLE_USER_HOME="$HOME_GRADLE_TMP"
  
    export ANDROID_SDK_ROOT="${android-pkgs.androidRootSdk}"
    export ANDROID_NDK_ROOT="${android-pkgs.androidRootNdk}"

    bunx --bun react-native build-android --mode=release
  '';

  installPhase = ''
    mkdir -p $out/dist

    cp -R ./dist $out
  '';
}
