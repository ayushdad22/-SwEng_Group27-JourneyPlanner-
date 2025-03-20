# We configure graphhopper through a nix generated yaml file so we can fetch stuff like osm data from the internet without placing it in our git repo
{
  fetchurl,
  formats,
  ...
}: let
  # Fetch the osm data for ireland
  datareader = fetchurl {
    url = "https://download.geofabrik.de/europe/ireland-and-northern-ireland-latest.osm.pbf";
    hash = "sha256-s+demXbH/Ew0EujOxb4BT8/cdIfbOy4RfEmxExrmHlw=";
  };

  # Fetch dublin bus data
  gtfs = fetchurl {
    url = "https://transitfeeds.com/p/transport-for-ireland/782/20230315/download";
    hash = "sha256-ZqQeawvA6x1sydy21EpbnE4lolDhgpjEjDLZY5Q8kq4=";
  };
in
  # Produce a graphhopper yaml file from nix code
  (formats.yaml {}).generate "graphhopper-configuration.yml" {
    graphhopper = {
      "datareader.file" = datareader;
      "gtfs.file" = gtfs;

      profiles = [
        {
          name = "foot";
          custom_model_files = ["foot.json"];
        }
        {
          name = "pt";
          custom_model_files = ["bus.json"];
        }
      ];

      "graph.location" = ".graphs/dublin";

      "import.osm.ignored_highways" = ["motorway" "trunk"];
      "graph.encoded_values" = "foot_access, foot_average_speed, foot_priority, foot_road_access, hike_rating, mtb_rating, country, road_class, road_access, max_weight, max_width, max_height, bus_access, car_average_speed";
    };

    server = {
      application_connectors = [
        {
          type = "http";
          port = 8989;
          bind_host = "localhost";
        }
      ];
      admin_connectors = [
        {
          type = "http";
          port = 8990;
          bind_host = "localhost";
        }
      ];
    };
  }
