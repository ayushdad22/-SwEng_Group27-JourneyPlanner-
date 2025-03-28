{
  callPackage,
  bun2nix,
  site ? callPackage ../frontend/webDerivation.nix {inherit bun2nix;},
  name ? "backend",
  version ? "1.0.0",
  stdenv,
  makeWrapper,
  fastapi-cli,
  ...
}: let
  pythonPackages = callPackage ./pythonPackages.nix {};
in
  stdenv.mkDerivation {
    name = name;
    version = version;

    src = ./.;

    # Build time inputs
    nativeBuildInputs = [
      makeWrapper
    ];

    # Copy the src files to $out/bin
    buildPhase = ''
      mkdir -p $out/bin
      mkdir -p $out/lib/{src,data}

      cp -r src/* $out/lib/src
      cp -r data/* $out/lib/data
    '';

    # Produce a binary capable of launching the app
    installPhase = ''
      makeWrapper "${fastapi-cli}/bin/fastapi" $out/bin/${name} \
        --add-flags "run src/main.py" \
        --chdir "$out/lib" \
        --set FRONTEND_SITE_DIR "${site}/dist" \
        --set PYTHONPATH "${pythonPackages}/${pythonPackages.sitePackages}" \
        --prefix PATH : "${pythonPackages}/bin"
    '';
  }
