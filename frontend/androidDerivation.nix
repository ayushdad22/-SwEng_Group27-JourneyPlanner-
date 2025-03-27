{
  bun2nix,
  curl,
  bun,
  rsync,
  nodejs,
  vips,
  eas-cli,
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
    nodejs
    vips
    eas-cli
  ];

  buildPhase = ''
    eas build --platform android --local
  '';

  installPhase = ''
    mkdir -p $out/dist

    cp -R ./dist $out
  '';
}
