{
  writeShellScriptBin,
  callPackage,
  ...
}: let
  graphhopper = callPackage ./graphhopper.nix {};
in
  writeShellScriptBin "graphhopper" ''
    ${graphhopper}/bin/graphhopper $@

    # Exit if no errors caught from graphhopper
    if [ $? -eq 0 ]; then
        exit 0
    fi

    echo -e "\nCaught error from graphhopper, clearing cache and trying again!\n"

    # Clear cache and start again
    rm -rf .graphs

    ${graphhopper}/bin/graphhopper $@
  ''
