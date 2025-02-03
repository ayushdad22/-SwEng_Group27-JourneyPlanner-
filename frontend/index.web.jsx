import { createRoot } from "react-dom/client";

import App from "./src/App.tsx";
import { View } from "react-native";

createRoot(document.querySelector("#root")).render(<App />);
