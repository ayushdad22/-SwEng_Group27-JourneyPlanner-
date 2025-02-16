{
  pkgs ? import <nixpkgs>,
  name ? "frontend",
  version ? "1.0.0",
  ...
}:
pkgs.buildNpmPackage {
  name = name;
  version = version;

  src = ./.;

  npmDeps = pkgs.importNpmLock {
    npmRoot = ./.;
  };

  npmConfigHook = pkgs.importNpmLock.npmConfigHook;

  dontNpmBuild = true;

  # Produce the expo web build
  buildPhase = ''
    ${pkgs.bun}/bin/bunx expo export -p web
  '';

  # Install the build files to $out/site
  installPhase = ''
    mkdir -p $out/site

    cp -r dist/* $out/site
  '';
}
