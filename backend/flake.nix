{
  description = "Nix flake for release builds of the backend";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";

    flake-utils.url = "github:numtide/flake-utils";

    frontend = {
      url = "../frontend";
      inputs.nixpkgs.follows = "nixpkgs";
      inputs.flake-utils.follows = "flake-utils";
    };
  };

  outputs = {
    nixpkgs,
    flake-utils,
    ...
  } @ inputs:
    flake-utils.lib.eachDefaultSystem (system: let
      pkgs = nixpkgs.legacyPackages.${system};

      name = "backend";
      version = "1.0.0";

      frontend = inputs.frontend.packages.${system}.web;

      derivation = import ./derivation.nix {
        inherit pkgs name version frontend;
      };
    in {
      # Expose the web build of the frontend
      defaultPackage = derivation;

      defaultApp = {
        type = "app";
        program = "${derivation}/bin/${name}";
      };
    });
}
