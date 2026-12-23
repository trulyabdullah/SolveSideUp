import { createRoot } from "react-dom/client";
import "./styles.css";
import AuthGate from "./AuthGate";

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Missing #root element in index.html");
}

createRoot(rootElement).render(<AuthGate />);
