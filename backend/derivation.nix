{
  pkgs ? import <nixpkgs>,
  site ? import ../frontend/webDerivation.nix {inherit pkgs;},
  name ? "backend",
  version ? "1.0.0",
  ...
}: let
  pythonPackages = import ./pythonPackages.nix {inherit pkgs;};
in
  pkgs.stdenv.mkDerivation {
    name = name;
    version = version;

    src = ./.;

    # Build time inputs
    nativeBuildInputs = with pkgs; [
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
      makeWrapper "${pkgs.pypy}/bin/pypy" $out/bin/${name} \
        --add-flags "${pkgs.fastapi-cli}/bin/fastapi run src/main.py" \
        --set FRONTEND_SITE_DIR "${site}/site" \
        --set PYTHONPATH "${pythonPackages}/${pythonPackages.sitePackages}" \
        --prefix PATH : "${pythonPackages}/bin"
    '';
  }
