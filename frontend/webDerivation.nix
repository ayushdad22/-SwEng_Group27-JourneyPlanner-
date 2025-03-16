{
  bun2nix,
  curl,
  bun,
  rsync,
  nodejs,
  vips,
  ...
}:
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
    vips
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
