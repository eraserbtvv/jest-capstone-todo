import { describe, expect, test } from "@jest/globals";
import { createTask } from "./todo";
import { formatTask } from "./formatTask";

describe("formatTask", () => {
  test("форматирует активную задачу с пустой отметкой", () => {
    const task = createTask("Хлеб");

    const formattedTask = formatTask(task);

    expect(formattedTask).toBe("[ ] Хлеб");
  });

  test("форматирует выполненную задачу с отметкой x", () => {
    const task = { title: "Хлеб", done: true };

    const formattedTask = formatTask(task);

    expect(formattedTask).toBe("[x] Хлеб");
  });
});
