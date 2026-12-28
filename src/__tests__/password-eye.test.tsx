import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LoginBoard } from "@/components/auth/boards/Login";
import { SignupBoard } from "@/components/auth/boards/Signup";
import { ErrWrongPasswordBoard } from "@/components/auth/boards/ErrWrongPassword";
import { SetNewPasswordBoard } from "@/components/auth/boards/SetNewPassword";

const boards = [
  ["login", LoginBoard, 1], ["sign up", SignupBoard, 1], ["wrong password", ErrWrongPasswordBoard, 1], ["new password", SetNewPasswordBoard, 2],
] as const;

describe("eye button on password boxes", () => {
  it.each(boards)("%s: hidden first, shows on click, hides again, never submits", (_n, Board, count) => {
    const submit = vi.fn();
    const f = { pw: "Abc12345", epw: "Abc12345", spw: "Abc12345", npw: "Abc12345", npw2: "Abc12345" };
    const { container } = render(<Board v={{ f, on: () => () => {}, submit }} />);
    const boxes = [...container.querySelectorAll<HTMLInputElement>("input[type=password]")];
    expect(boxes).toHaveLength(count);
    const eyes = screen.getAllByRole("button", { name: "Show password" });
    expect(eyes).toHaveLength(count);
    fireEvent.click(eyes[0]);
    expect(boxes[0].type).toBe("text");
    expect(boxes[0].value).toBe("Abc12345");
    if (boxes[1]) expect(boxes[1].type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(boxes[0].type).toBe("password");
    expect(submit).not.toHaveBeenCalled();
  });
});
