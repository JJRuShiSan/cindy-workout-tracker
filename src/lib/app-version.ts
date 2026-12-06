import pkg from "../../package.json";

/** The app's version, from package.json. Import it from server code only, so package.json stays out of the browser bundle. */
export const APP_VERSION: string = pkg.version;
