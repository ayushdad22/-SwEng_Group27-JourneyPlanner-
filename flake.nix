{
  description = "Deployment for realtime transport app server cluster";

  inputs = {
    deploy-rs.url = "github:serokell/deploy-rs";

    bun2nix.url = "github:baileyluTCD/bun2nix";

    # GTFS source for graphhopper
    gtfs-data = {
      url = "file+https://files.mobilitydatabase.org/tld-5901/tld-5901-202503200207/tld-5901-202503200207.zip";
      flake = false;
    };

    # Map data for graphhopper
    osm-data = {
      url = "https://download.geofabrik.de/europe/ireland-and-northern-ireland-240101.osm.pbf";
      flake = false;
    };
  };

  outputs = {
    self,
    nixpkgs,
    deploy-rs,
    gtfs-data,
    osm-data,
    ...
  } @ inputs: let
    url = "ec2-16-170-163-55.eu-north-1.compute.amazonaws.com";

    name = "realtime-transport-app";

    system = "x86_64-linux";

    bun2nix = inputs.bun2nix.defaultPackage.${system};
  in {
    # Define the NixOS system to deploy
    nixosConfigurations.${name} = nixpkgs.lib.nixosSystem {
      inherit system;
      modules = [
        # Hardware configuration for deploying to aws
        "${nixpkgs}/nixos/modules/virtualisation/amazon-image.nix"

        # Our system configuration for the deployment
        ./nix/configuration.nix
      ];

      specialArgs = {
        inherit name url bun2nix gtfs-data osm-data;
      };
    };

    # Define the system to connect to deploy on
    deploy.nodes.${name} = {
      hostname = url;
      sshUser = "root";
      sshOpts = ["-i" "${name}.pem"];
      fastConnection = true;
      profiles.system = {
        user = "root";
        path = deploy-rs.lib.${system}.activate.nixos self.nixosConfigurations.${name};
      };
    };

    # Use deploy-rs mistake checker
    checks = builtins.mapAttrs (system: deployLib: deployLib.deployChecks self.deploy) deploy-rs.lib;
  };
}
