{
  writeShellScriptBin,
  callPackage,
  ...
}: let
  graphhopper = callPackage ./graphhopper.nix {};
in
  writeShellScriptBin "graphhopper" ''
    echo -e "Loading graphhopper from wrapper script...\n"

    ${graphhopper}/bin/graphhopper $@

    # Exit if no errors caught from graphhopper
    if [ $? -eq 0 ]; then
        echo -e "Successful Execution of Graphhopper, exiting without touching cache...\n"
        exit 0
    fi

    echo -e "\nCaught error from graphhopper, clearing cache and trying again!\n"

    # Clear cache and start again
    rm -rf .graphs

    echo -e "Restarting graphhopper...\n"
    ${graphhopper}/bin/graphhopper $@
  ''
