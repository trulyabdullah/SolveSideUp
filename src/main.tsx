import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/martian-mono/standard.css";
import { BrowserRouter } from "react-router";
import "./styles.css";
import { Component, type ReactNode } from "react";
import AuthGate from "./AuthGate";
import "./thermal.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Missing #root element in index.html");
}

class Recovery extends Component<{ children: ReactNode }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		return this.state.failed ? (
			<main className="setup stack">
				<h1>Something went wrong.</h1>
				<button onClick={() => location.reload()}>
					Reload SolveSideUp
				</button>
			</main>
		) : (
			this.props.children
		);
	}
}
createRoot(rootElement).render(
	<BrowserRouter>
		<Recovery>
			<AuthGate />
		</Recovery>
	</BrowserRouter>,
);
