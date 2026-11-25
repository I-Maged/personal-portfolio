import { render, screen } from "@testing-library/react";
import Home from "./page";

describe("Home (smoke)", () => {
  it("renders without crashing", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});