// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { Plate } from "./road/plate";
import { Road, Steps } from "./road/road";
import { currentPage } from "./shell/nav-links";
import { Check, TextField } from "./ui/field";
import { Status } from "./ui/status";

afterEach(cleanup);

describe("Status", () => {
  test("a known code has its shape and its words", () => {
    const { container } = render(<Status code="delayed" label="Delayed" />);
    expect(container.querySelector(".status-delayed svg")).not.toBeNull();
    expect(container.textContent).toBe("Delayed");
  });

  test.each(["weighing", "constructor"])(
    "a code it doesn't know, %s, is its words",
    (code) => {
      const { container } = render(<Status code={code} label="At the weighbridge" />);
      expect(container.querySelector("svg")).toBeNull();
      expect(container.firstElementChild?.className).toBe("status");
      expect(container.textContent).toBe("At the weighbridge");
    },
  );
});

describe("Plate", () => {
  test("is laid out as on the truck, and read out as written", () => {
    render(<Plate number="3-OR-20975" />);
    expect(screen.getByRole("img", { name: "Plate 3-OR-20975" }).textContent).toBe(
      "3ኦሮOR20975",
    );
  });

  test("another country's or an odd one is shown as typed", () => {
    render(<Plate number="D 41-207" />);
    expect(screen.getByRole("img", { name: "Plate D 41-207" }).textContent).toBe(
      "D 41-207",
    );
  });
});

describe("Road", () => {
  test("keeps every truck on it, in its lane", () => {
    render(
      <Road
        trucks={[
          { at: -20, href: "/a", label: "A" },
          { at: 140, back: true, href: "/b", label: "B" },
        ]}
      />,
    );
    const place = (name: string) => {
      const truck = screen.getByRole("link", { name });
      return [truck.style.getPropertyValue("--at"), truck.classList.contains("back")];
    };
    expect(place("A")).toEqual(["4%", false]);
    expect(place("B")).toEqual(["96%", true]);
  });

  test("the truck is beside what is happening now", () => {
    render(
      <Steps
        steps={[
          { title: "Booked", state: "done" },
          { title: "On the way", state: "now" },
          { title: "Delivered", state: "next" },
        ]}
      />,
    );
    const now = screen.getAllByRole("listitem").filter((li) => li.querySelector("svg"));
    expect(now.map((li) => li.textContent)).toEqual(["On the way"]);
    expect(now[0]?.getAttribute("aria-current")).toBe("step");
  });
});

describe("fields", () => {
  test("a refusal is read out with the field, before its hint", () => {
    render(
      <TextField name="mobile" label="Mobile" hint="To text them" error="10 digits" />,
    );
    const field = screen.getByRole("textbox", { name: "Mobile" });
    expect(field.getAttribute("aria-invalid")).toBe("true");
    const words = field
      .getAttribute("aria-describedby")
      ?.split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(words).toEqual(["10 digits", "To text them"]);
  });

  test("choices that share a name have labels of their own", () => {
    render(
      <fieldset>
        <Check type="radio" name="driver" value="ruth" label="Ruth" />
        <Check type="radio" name="driver" value="hana" label="Hana" />
      </fieldset>,
    );
    const group = within(screen.getByRole("group"));
    expect(group.getByRole<HTMLInputElement>("radio", { name: "Hana" }).value).toBe(
      "hana",
    );
  });
});

test("the section a page is in is the longest address that holds it", () => {
  const page = (name: string, href: string) => ({ name, href, label: name });
  const pages = [
    page("overview", "/app"),
    page("shipments", "/app/shipments"),
    page("companies", "/platform"),
    page("health", "/platform/health"),
    { ...page("billing", "/platform/billing"), also: "/platform/invoices" },
  ];
  expect(currentPage(pages, "/app")?.href).toBe("/app");
  expect(currentPage(pages, "/app/shipments/4F2K")?.href).toBe("/app/shipments");
  expect(currentPage(pages, "/platform/tenants/7")?.name).toBe("companies");
  expect(currentPage(pages, "/platform/health")?.name).toBe("health");
  expect(currentPage(pages, "/platform/invoices/7")?.name).toBe("billing");
  expect(currentPage(pages, "/app/account")).toBeUndefined();
  expect(currentPage(pages, "/app/shipping")).toBeUndefined();
});
