{
  self,
  pkgs,
  name,
  version,
  ...
}:
pkgs.buildNpmPackage {
  name = name;
  version = version;

  src = self;

  npmDeps = pkgs.importNpmLock {
    npmRoot = self;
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
