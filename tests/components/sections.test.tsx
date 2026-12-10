import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import About from "@/components/sections/about/About";
import Hero from "@/components/sections/hero/Hero";
import HeroActions from "@/components/sections/hero/HeroActions";
import HeroCopy from "@/components/sections/hero/HeroCopy";
import HeroImage from "@/components/sections/hero/HeroImage";
import Portrait from "@/components/sections/hero/Portrait";
import PortraitFrame from "@/components/sections/hero/PortraitFrame";
import Skills from "@/components/sections/hero/Skills";
import Services from "@/components/sections/services/Services";

describe("Hero", () => {
  it("renders the introduction copy and portrait in the home section", () => {
    const { container } = render(<Hero />);

    expect(container.querySelector("section#home")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hi, I'm Maged",
    );
    expect(
      screen.getByRole("img", { name: "Abstract portrait placeholder" }),
    ).toBeInTheDocument();
  });
});

describe("HeroCopy", () => {
  it("introduces the developer, actions, and skills", () => {
    const { container } = render(<HeroCopy />);

    expect(screen.getByText("Welcome to my world")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "I build thoughtful digital experiences.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Skills I use:")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Say Hello ↗" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("svg")).toHaveLength(14);
  });
});

describe("HeroActions", () => {
  it("links both calls to action to the contact page", () => {
    render(<HeroActions />);

    expect(screen.getByRole("link", { name: "Say Hello ↗" })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(
      screen.getByRole("link", { name: "View My Work ↓" }),
    ).toHaveAttribute("href", "/contact");
  });
});

describe("portrait components", () => {
  it("provides an accessible abstract portrait", () => {
    render(<Portrait />);

    expect(
      screen.getByRole("img", { name: "Abstract portrait placeholder" }),
    ).toBeInTheDocument();
  });

  it("wraps the portrait in a hero image frame", () => {
    const { container } = render(<HeroImage />);
    expect(
      screen.getByRole("img", { name: "Abstract portrait placeholder" }),
    ).toBeInTheDocument();
    expect(container.querySelector("div")).toBeInTheDocument();
  });

  it("renders a portrait frame around its child", () => {
    render(<PortraitFrame />);

    expect(
      screen.getByRole("img", { name: "Abstract portrait placeholder" }),
    ).toBeInTheDocument();
  });
});

describe("Skills", () => {
  it("shows fourteen technology icons", () => {
    const { container } = render(<Skills />);
    expect(container.querySelectorAll("svg")).toHaveLength(14);
  });
});

describe("About", () => {
  it("lists the three education entries", () => {
    const { container } = render(<About />);

    expect(
      screen.getByRole("heading", { level: 2, name: "About Me" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Education" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Professional Master in Software Engineering"),
    ).toBeInTheDocument();
    expect(screen.getByText("2025 - 2026")).toBeInTheDocument();
    expect(container.querySelectorAll("article")).toHaveLength(3);
  });
});

describe("Services", () => {
  const expectedServices = [
    {
      title: "Frontend",
      description:
        "Building responsive, accessible interfaces that turn designs into intuitive, high-performing experiences across devices and modern browsers.",
    },
    {
      title: "Backend",
      description:
        "Developing secure, scalable server-side systems, APIs, and databases that power reliable applications and seamless data-driven functionality.",
    },
    {
      title: "Full-Stack",
      description:
        "Delivering end-to-end applications, connecting polished user interfaces with robust backend services, databases, and reliable deployment workflows.",
    },
    {
      title: "AI Engineering",
      description:
        "Integrating intelligent models into practical products, building AI-powered features that automate processes, enhance decisions, and improve user experiences.",
    },
  ];

  it("renders the services section heading", () => {
    const { container } = render(<Services />);

    expect(container.querySelector("section#features")).toBeInTheDocument();
    expect(screen.getByText("Services")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "What I Do" }),
    ).toBeInTheDocument();
  });

  it("renders one card per service in order", () => {
    render(<Services />);

    expect(screen.getAllByRole("article")).toHaveLength(
      expectedServices.length,
    );
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(expectedServices.map(({ title }) => title));
  });

  it("pairs each service title with its own description", () => {
    render(<Services />);

    screen.getAllByRole("article").forEach((card, index) => {
      const { title, description } = expectedServices[index];

      expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe(
        title,
      );
      expect(within(card).getByText(description)).toBeInTheDocument();
    });
  });

  it("keeps the service icons decorative", () => {
    const { container } = render(<Services />);
    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(expectedServices.length);
    icons.forEach((icon) => {
      expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
