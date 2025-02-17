# Realtime Transport App frontend

This is an [Fastapi](https://fastapi.tiangolo.com/) python project.

Dependencies and development environment are managed with [devenv](https://devenv.sh/)

## Development

Start the app with:

   ```bash
    devenv up
   ```

Add python package dependencies to `./pythonPackages.nix`.
Search for python packages [here](https://search.nixos.org/packages?query=python312Packages)

## Production

Produce a production build with:

- `devenv build` -> Creates the output binary package and returns the nix store

You can run that binary with `cd <returned path>/bin` and then opening the binary file at that location

