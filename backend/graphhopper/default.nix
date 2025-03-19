{
  fetchFromGitHub,
  stdenv,
  graalvm-ce,
  maven,
  fetchurl,
  ...
}: let
  # Graphhopper source code
  src = fetchFromGitHub {
    owner = "graphhopper";
    repo = "graphhopper";
    rev = "1951462222b799f92273cf21a0f6f100d3852060";
    hash = "sha256-E8/oQLZcFKQI8bv8gCwGlLgvOKLFL5tsy8LfpaO0GL0=";
  };

  # Patch graphhopper to remove npm fetch so we can do it manually
  patches = [./graphhopper-web-bundle.patch];

  # Graphhopper maps bundle
  maps-bundle = fetchurl {
    name = "@graphhopper/graphhopper-maps-bundle-0.0.0-f1035a20ddd234ba303f95189b3c338d4ea2e64f";
    url = "https://registry.npmjs.org/@graphhopper/graphhopper-maps-bundle/-/graphhopper-maps-bundle-0.0.0-4718098d1db1798841a4d12f1727e8e8f7eab202.tgz";
    hash = "sha256-jZTNJfmMWJQHpJ8um3yTBx/KtIfdr0EwKJ9kSFalWJQ=";
  };

  # Fixed-output derivation for Maven dependencies
  dependencies = stdenv.mkDerivation {
    name = "graphhopper-dependencies";

    inherit src patches;

    buildInputs = [maven];

    # Download all maven dependencies
    buildPhase = ''
      mvn de.qaware.maven:go-offline-maven-plugin:resolve-dependencies \
        -Dmaven.repo.local=$out/.m2 \
        -Dmaven.wagon.rto=5000 \
        -T 1C
    '';

    # Remove cache files and timestamps
    installPhase = ''
      find $out/.m2 -type f -name "*.lastUpdated" -delete
      find $out/.m2 -type f -name "resolver-status.properties" -delete
      find $out/.m2 -type f -name "_remote.repositories" -delete
    '';

    # Fixed output to allow reproducible network access
    outputHashAlgo = "sha256";
    outputHashMode = "recursive";
    outputHash = "0ymmysig3imm3brinpgsh1j4gnj3ph17j82l89fjvp5kvjmm5d3a";
  };
in
  # Compile GraphHopper using the cached dependencies
  stdenv.mkDerivation rec {
    name = "graphhopper";

    inherit src patches;

    buildInputs = [graalvm-ce maven];

    buildPhase = ''
      mkdir -p /build/source/web-bundle/target/
      ln -s ${maps-bundle} /build/source/web-bundle/target/graphhopper-graphhopper-maps-bundle-0.0.0-4718098d1db1798841a4d12f1727e8e8f7eab202.tgz

      # Compile the application using pre-downloaded dependencies
      mvn package --offline \
        -Dmaven.repo.local=${dependencies}/.m2 \
        -DskipTests \
        -T 1C

      # Compile a native static binary with GraalVM
      native-image --no-fallback --enable-all-security-services \
        -H:+UnlockExperimentalVMOptions \
        -H:Name=${name} \
        -jar web/target/graphhopper-web-11.0-SNAPSHOT.jar
    '';

    # Write out the graphhoper binary
    installPhase = ''
      mkdir -p $out/bin
      cp ${name} $out/bin/
    '';
  }
