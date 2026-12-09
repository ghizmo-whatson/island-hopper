import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../src/App";

const EXAMPLE = [
  "Greetings from Cyprus!",
  "Nicosia → Troodos → Paphos",
  "🏙️⛰️🏛️",
  "3 stops, 0 regrets.",
];

function setup() {
  const user = userEvent.setup();
  render(<App />);
  return { user };
}

async function addStops(
  user: ReturnType<typeof userEvent.setup>,
  names: string[],
) {
  for (const name of names) {
    await user.click(
      screen.getByRole("button", { name: `Add ${name} to My Trip` }),
    );
  }
}

function postcard() {
  return screen.getByRole("region", { name: "Greetings from Cyprus!" });
}

function lines() {
  return Array.from(postcard().querySelectorAll("h3, p")).map(
    (element) => element.textContent,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Trip postcard", () => {
  it("offers Write my postcard only when the trip has a stop (criterion 1)", async () => {
    const { user } = setup();
    expect(
      screen.queryByRole("button", { name: "Write my postcard" }),
    ).not.toBeInTheDocument();

    await addStops(user, ["Paphos"]);
    expect(
      within(screen.getByRole("region", { name: "My Trip" })).getByRole(
        "button",
        { name: "Write my postcard" },
      ),
    ).toBeInTheDocument();
  });

  it("shows exactly the example postcard line by line (criterion 2)", async () => {
    const { user } = setup();
    await addStops(user, ["Nicosia", "Paphos", "Troodos"]);
    await user.click(screen.getByRole("button", { name: "Move Troodos up" }));
    expect(
      screen.queryByRole("region", { name: "Greetings from Cyprus!" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Write my postcard" }));

    expect(lines()).toEqual(EXAMPLE);
    expect(
      within(postcard()).getByRole("heading", {
        name: "Greetings from Cyprus!",
      }),
    ).toBeInTheDocument();
  });

  it("uses the singular sign-off for one stop (criterion 2)", async () => {
    const { user } = setup();
    await addStops(user, ["Paphos"]);
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));
    expect(lines()).toEqual([
      "Greetings from Cyprus!",
      "Paphos",
      "🏛️",
      "1 stop, 0 regrets.",
    ]);
  });

  it("hides the emoji line from screen readers (clarification)", async () => {
    const { user } = setup();
    await addStops(user, ["Nicosia"]);
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));
    expect(screen.getByText("🏙️", { selector: "p" })).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("updates straight away and closes when the trip is empty (criterion 3)", async () => {
    const { user } = setup();
    await addStops(user, ["Nicosia", "Paphos"]);
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));

    await user.click(
      screen.getByRole("button", { name: "Add Troodos to My Trip" }),
    );
    expect(lines()).toEqual([
      "Greetings from Cyprus!",
      "Nicosia → Paphos → Troodos",
      "🏙️🏛️⛰️",
      "3 stops, 0 regrets.",
    ]);

    await user.click(screen.getByRole("button", { name: "Move Troodos up" }));
    expect(lines()[1]).toBe("Nicosia → Troodos → Paphos");

    await user.click(
      screen.getByRole("button", { name: "Remove Nicosia from My Trip" }),
    );
    expect(lines()).toEqual([
      "Greetings from Cyprus!",
      "Troodos → Paphos",
      "⛰️🏛️",
      "2 stops, 0 regrets.",
    ]);

    await user.click(
      screen.getByRole("button", { name: "Remove Troodos from My Trip" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Remove Paphos from My Trip" }),
    );
    expect(
      screen.queryByRole("region", { name: "Greetings from Cyprus!" }),
    ).not.toBeInTheDocument();

    // Adding a stop later does not bring the old postcard back.
    await addStops(user, ["Larnaca"]);
    expect(
      screen.queryByRole("region", { name: "Greetings from Cyprus!" }),
    ).not.toBeInTheDocument();
  });

  it("copies the postcard text and announces it each time (criterion 4)", async () => {
    const { user } = setup();
    await addStops(user, ["Nicosia", "Paphos", "Troodos"]);
    await user.click(screen.getByRole("button", { name: "Move Troodos up" }));
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));

    await user.click(screen.getByRole("button", { name: "Copy postcard" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Postcard copied."),
    );
    expect(await navigator.clipboard.readText()).toBe(EXAMPLE.join("\n"));

    // A second copy clears and re-sets the live region so it is announced again.
    const mutations: string[] = [];
    const observer = new MutationObserver(() =>
      mutations.push(screen.getByRole("status").textContent ?? ""),
    );
    observer.observe(screen.getByRole("status"), {
      childList: true,
      characterData: true,
      subtree: true,
    });
    await user.click(screen.getByRole("button", { name: "Copy postcard" }));
    await waitFor(() => expect(mutations).toContain("Postcard copied."));
    observer.disconnect();
    expect(mutations[0]).toBe("");
  });

  it("reports a failed copy (criterion 4)", async () => {
    const { user } = setup();
    await addStops(user, ["Paphos"]);
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );

    await user.click(screen.getByRole("button", { name: "Copy postcard" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Couldn't copy. Select the text and copy it yourself.",
      ),
    );
  });

  it("can be opened and copied with the keyboard only (criterion 6)", async () => {
    const { user } = setup();
    await addStops(user, ["Paphos"]);

    screen.getByRole("button", { name: "Write my postcard" }).focus();
    await user.keyboard("{Enter}");
    screen.getByRole("button", { name: "Copy postcard" }).focus();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Postcard copied."),
    );
  });

  it("starts closed after a remount while the trip is kept (criterion 5)", async () => {
    const { user } = setup();
    await addStops(user, ["Paphos"]);
    await user.click(screen.getByRole("button", { name: "Write my postcard" }));
    expect(postcard()).toBeInTheDocument();

    document.body.innerHTML = "";
    render(<App />);
    expect(
      screen.queryByRole("region", { name: "Greetings from Cyprus!" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Paphos from My Trip" }),
    ).toBeInTheDocument();
  });
});
