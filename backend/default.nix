{
  callPackage,
  bun2nix,
  site ? callPackage ../frontend/webDerivation.nix {inherit bun2nix;},
  name ? "backend",
  version ? "1.0.0",
  stdenv,
  makeWrapper,
  pypy,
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
      mkdir -p $out/bin/src

      cp -r src/* $out/bin/src
    '';

    # Produce a binary capable of launching the app
    # Interpret through pypy for speed boost to number crunching stuff (i.e. graph calculations to find the best path)
    installPhase = ''
      makeWrapper "${pypy}/bin/pypy" $out/bin/${name} \
        --add-flags "${fastapi-cli}/bin/fastapi run src/main.py" \
        --set FRONTEND_SITE_DIR "${site}/dist" \
        --set PYTHONPATH "${pythonPackages}/${pythonPackages.sitePackages}" \
        --prefix PATH : "${pythonPackages}/bin"
    '';
  }
