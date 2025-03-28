{
  pkgs,
  name,
  bun2nix,
  ...
}: let
  server-port = 8000;
  backend = pkgs.callPackage ../backend/default.nix {inherit bun2nix;};
in {
  imports = [
    ../backend/graphhopper/module.nix
  ];

  # Enable useful nix features
  nix.settings.experimental-features = ["nix-command" "flakes"];

  # Useful tools on the machine itself
  environment.systemPackages = with pkgs; [
    neovim
  ];

  # Security settings
  services.fail2ban.enable = true;
  networking.firewall = {
    enable = true;
    allowedTCPPorts = [22 80 443 server-port];
    allowedUDPPorts = [22 80 443 server-port];
  };

  # Redirect http requests to our server
  services.nginx = {
    enable = true;
    recommendedProxySettings = true;
    virtualHosts."backend" = {
      locations."/" = {
        proxyPass = "http://0.0.0.0:${toString server-port}";
      };
    };
  };

  # Enable redis
  services.redis = {
    vmOverCommit = true;
    servers.${name}.enable = true;
  };

  # Run our app as a systemd service as we can get lightweight and easy restarts on failures
  systemd.services.${name} = {
    enable = true;
    description = "Realtime Transport App Server";
    serviceConfig = {
      ExecStart = "${pkgs.dotenvy}/bin/dotenvy -f /root/.env ${backend}/bin/backend";
      WorkingDirectory = "${backend}/bin";
      Restart = "on-failure";
    };
    after = ["graphhopper.target"];
    wantedBy = ["default.target"];
  };

  system.stateVersion = "24.11";
}
