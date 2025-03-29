{
  python3Packages,
  fetchFromGitHub,
  protobuf,
  python3,
  ...
}: let
  # For now the google transit package does not include python type stubs
  # Here, we just download it directly from the pull request which will introduce them
  google-transit = python3Packages.buildPythonPackage {
    pname = "google-transit";
    version = "1.0.0";

    src = fetchFromGitHub {
      owner = "sloria";
      repo = "gtfs-realtime-bindings";
      rev = "644f3b96a1a5685afa0e922eaa112d02a7a2fd65";
      sha256 = "sha256-wLsgPe+jwQ+jLI986b5vk4nSrKnEGwIDP+wql4v3BZg=";
    };

    postUnpack = ''
      ${protobuf}/bin/protoc --python_out=$sourceRoot/python/google/transit --proto_path=$sourceRoot gtfs-realtime.proto

      mv $sourceRoot/python $sourceRoot-tmp
      sourceRoot=$sourceRoot-tmp
    '';

    doCheck = false;
    pythonImportsCheck = ["google.transit"];
  };
in
  # Find avalible python packages on
  # https://search.nixos.org/packages?query=python312Packages
  python3.withPackages
  (ps:
    with ps; [
      # Web server tools
      fastapi
      fastapi-cli

      # App configuration
      pydantic-settings

      # Unit testing framework
      pytest

      # Redis sdk
      redis

      # Real time transport api
      google-transit
      ps.protobuf

      # Graph api
      rustworkx

      # HTTP Requests
      httpx
      requests
    ])
