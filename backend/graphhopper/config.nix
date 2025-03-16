# We configure graphhopper through a nix generated yaml file so we can fetch stuff like osm data from the internet without placing it in our git repo
{
  formats,
  gtfs-data,
  osm-data,
  ...
}:
# Produce a graphhopper yaml file from nix code, so we can fetch things like gtfs data beforehand and use a fixed path to it
(formats.yaml {}).generate "graphhopper-configuration.yml" {
  graphhopper = {
    "datareader.file" = osm-data;
    "gtfs.file" = gtfs-data;
    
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
    "graph.dataaccess.default_type" = "MMAP"; 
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
