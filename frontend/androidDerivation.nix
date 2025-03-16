{
  bun2nix,
  curl,
  bun,
  rsync,
  nodejs,
  vips,
  java,
  gradle,
  androidPkgs,
  ...
}: let
  gradleModules = import gradle-dot-nix {
    inherit pkgs;
    gradle-verification-metadata-file = ./android/gradle/verification-metadata.xml;
    local-repos = ["${nodeModules}/node_modules/jsc-android/dist"];
  };
in
  bun2nix.mkBunDerivation {
    name = "frontend-web";
    version = "1.0.0";

    src = ./.;

    bunNix = ./bun.nix;

    nativeBuildInputs = [
      curl
      bun
      rsync
      nodejs
      nodejs
      vips
      java
      androidPkgs.androidsdk
      androidPkgs.platform-tools
      (gradle.override {inherit java;})
    ];

    buildPhase = ''
      export EXPO_OFFLINE=1

      bun ./node_modules/.bin/expo export -p web
    '';

    installPhase = ''
      mkdir -p $out/dist

      cp -R ./dist $out
    '';
  }
