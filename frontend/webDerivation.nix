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

  # Expo must be invoked with node only
  buildPhase = ''
    node ./node_modules/.bin/expo export -p web
  '';

  installPhase = ''
    mkdir -p $out/dist

    cp -R ./dist $out
  '';
}
