{
  pkgs,
  gtfs-data,
  osm-data,
  ...
}: let
  graphhopper = pkgs.callPackage ./default.nix {};
  graphhopper-config = pkgs.callPackage ./config.nix {inherit gtfs-data osm-data;};

  user = "graphhopper";
  group = "graphhopper";

  home = "/var/lib/graphhopper";
in {
  # Isolate the graphhopper process as it's own user
  users.users.${user} = {
    inherit home group;

    description = "Graphhopper user process";
    createHome = true;
    isSystemUser = true;
  };
  users.groups.${group} = {};

  systemd.targets.${user} = {
    description = "GraphHopper Service Ready";
    wantedBy = ["multi-user.target"];
  };

  # Run graphhopper as a systemd service as we can get lightweight and easy restarts on failures
  systemd.services.graphhopper = {
    enable = true;
    description = "GraphHopper Routing Engine";
    after = ["network.target"];
    wantedBy = ["${user}.target"];

    serviceConfig = {
      ExecStart = "${graphhopper}/bin/graphhopper server ${graphhopper-config}";

      # Give graphhopper it's own system user directory
      WorkingDirectory = home;
      StateDirectory = user;
      User = user;
      Group = group;

      # Restart on failure
      Restart = "on-failure";
      RestartSec = "5s";

      # Security best practices
      PrivateTmp = true;
      ProtectSystem = "strict";
      ProtectHome = "read-only";
      NoNewPrivileges = true;
    };
  };
}
