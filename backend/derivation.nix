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
    installPhase = ''
      makeWrapper "${pkgs.fastapi-cli}/bin/fastapi" $out/bin/${name} \
        --add-flags "run src/main.py" \
        --set FRONTEND_SITE_DIR "${site}/site" \
        --set PYTHONPATH "${pythonPackages}/${pythonPackages.sitePackages}" \
        --prefix PATH : "${pythonPackages}/bin"
    '';
  }
