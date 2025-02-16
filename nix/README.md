# Nix Deployment

This folder contains the nix code for creating our production build using [deploy-rs](https://github.com/serokell/deploy-rs).

## Usage

Login to the [AWS EC2 Console](https://904233112257-qqgglcnr.eu-north-1.console.aws.amazon.com/ec2/home?region=eu-north-1) and check that the instance/s is/are running.

Download `realtime-transport-app.pem` from the discord server api-keys channel and place it in the root of the project.
Give it the correct permissions for SSH with `chmod 400 "realtime-transport-app.pem`.

In the root of the project run `devenv shell` to bring our tools into scope, then `deploy` to build and upload a production build from the most recent commited changes on the `master` branch.
