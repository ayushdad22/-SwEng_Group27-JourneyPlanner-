{
  description = "Nix flake for release builds of the frontend";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";

    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = {
    self,
    nixpkgs,
    flake-utils,
    ...
  }:
    flake-utils.lib.eachDefaultSystem (system: let
      pkgs = nixpkgs.legacyPackages.${system};

      name = "frontend";
      version = "1.0.0";

      webDerivation = import ./web-derivation.nix {
        inherit pkgs name version self;
      };
    in {
      # Expose the web build of the frontend
      packages."web" = webDerivation;
    });
}
