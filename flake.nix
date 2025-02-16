{
  description = "Deployment for realtime transport app server cluster";

  inputs = {
    deploy-rs.url = "github:serokell/deploy-rs";
  };

  outputs = {
    self,
    nixpkgs,
    deploy-rs,
    ...
  } @ inputs: let
    url = "ec2-51-20-249-207.eu-north-1.compute.amazonaws.com";

    name = "realtime-transport-app";

    system = "x86_64-linux";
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
        inherit name url;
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
