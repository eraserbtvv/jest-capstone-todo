import {
  createTask,
  toggleTask,
  addTask,
  removeTask,
  findTask,
  countActive,
  summarizeTasks,
  loadTasks,
  scheduleAutosave,
  filterActive,
  renameTask,
} from "./todo";

describe("createTask", () => {
  test("создаёт активную задачу", () => {
    const title = "Хлеб";

    const task = createTask(title);

    expect(task).toEqual({ title: "Хлеб", done: false });
  });

  test.each([[""], [null], [undefined]])(
    "отклоняет название %p",
    (title) => {
      const createInvalidTask = () => createTask(title);

      expect(createInvalidTask).toThrow("Название задачи обязательно");
    }
  );
});

describe("toggleTask", () => {
  test.each([
    [false, true],
    [true, false],
  ])("меняет done с %p на %p в новой копии задачи", (done, expectedDone) => {
    const task = Object.freeze({ title: "Хлеб", done, priority: 2 });

    const toggledTask = toggleTask(task);

    expect(toggledTask).not.toBe(task);
    expect(toggledTask).toEqual({ title: "Хлеб", done: expectedDone, priority: 2 });
    expect(task).toEqual({ title: "Хлеб", done, priority: 2 });
  });
});

describe("addTask", () => {
  test("добавляет активную задачу в конец нового списка", () => {
    const existing = Object.freeze({ title: "Хлеб", done: true });
    const tasks = Object.freeze([existing]);

    const updatedTasks = addTask(tasks, "Молоко");

    expect(updatedTasks).not.toBe(tasks);
    expect(updatedTasks).toEqual([existing, { title: "Молоко", done: false }]);
    expect(tasks).toEqual([{ title: "Хлеб", done: true }]);
  });

  test.each([[""], [null], [undefined]])(
    "отклоняет название %p по правилу создания задачи",
    (title) => {
      const tasks = Object.freeze([]);

      const addInvalidTask = () => addTask(tasks, title);

      expect(addInvalidTask).toThrow("Название задачи обязательно");
    }
  );
});

describe("removeTask", () => {
  test("удаляет все точные совпадения и сохраняет порядок остальных задач", () => {
    const firstMatch = Object.freeze({ title: "Хлеб", done: false });
    const similarTitle = Object.freeze({ title: "Хлеб ржаной", done: false });
    const secondMatch = Object.freeze({ title: "Хлеб", done: true });
    const differentCase = Object.freeze({ title: "хлеб", done: true });
    const tasks = Object.freeze([firstMatch, similarTitle, secondMatch, differentCase]);

    const remainingTasks = removeTask(tasks, "Хлеб");

    expect(remainingTasks).not.toBe(tasks);
    expect(remainingTasks).toEqual([similarTitle, differentCase]);
    expect(tasks).toEqual([firstMatch, similarTitle, secondMatch, differentCase]);
  });

  test("возвращает новый список с теми же задачами, когда совпадений нет", () => {
    const tasks = Object.freeze([{ title: "Хлеб", done: false }]);

    const remainingTasks = removeTask(tasks, "Молоко");

    expect(remainingTasks).not.toBe(tasks);
    expect(remainingTasks).toEqual([{ title: "Хлеб", done: false }]);
  });

  test("возвращает новый пустой список для пустого списка задач", () => {
    const tasks = Object.freeze([]);

    const remainingTasks = removeTask(tasks, "Хлеб");

    expect(remainingTasks).not.toBe(tasks);
    expect(remainingTasks).toEqual([]);
  });
});

describe("findTask", () => {
  test("возвращает первую задачу с точным совпадением названия", () => {
    const firstMatch = { title: "Хлеб", done: false };
    const tasks = [
      { title: "хлеб", done: false },
      { title: "Хлеб ржаной", done: true },
      firstMatch,
      { title: "Хлеб", done: true },
    ];

    const foundTask = findTask(tasks, "Хлеб");

    expect(foundTask).toBeDefined();
    expect(foundTask).toBe(firstMatch);
  });

  test("возвращает undefined, когда совпадений нет", () => {
    const tasks = [{ title: "Хлеб", done: false }];

    const foundTask = findTask(tasks, "Молоко");

    expect(foundTask).toBeUndefined();
  });

  test("возвращает undefined для пустого списка задач", () => {
    const tasks = [];

    const foundTask = findTask(tasks, "Хлеб");

    expect(foundTask).toBeUndefined();
  });
});

describe("countActive", () => {
  test("возвращает ноль для пустого списка", () => {
    const tasks = [];

    const activeCount = countActive(tasks);

    expect(activeCount).toBe(0);
  });

  test("считает только активные задачи в смешанном списке", () => {
    const tasks = [
      { title: "Хлеб", done: false },
      { title: "Молоко", done: true },
      { title: "Чай", done: false },
    ];

    const activeCount = countActive(tasks);

    expect(activeCount).toBe(2);
  });

  test("считает все задачи, когда каждая активна", () => {
    const tasks = [
      { title: "Хлеб", done: false },
      { title: "Молоко", done: false },
    ];

    const activeCount = countActive(tasks);

    expect(activeCount).toBe(2);
  });

  test("возвращает ноль, когда все задачи выполнены", () => {
    const tasks = [
      { title: "Хлеб", done: true },
      { title: "Молоко", done: true },
    ];

    const activeCount = countActive(tasks);

    expect(activeCount).toBe(0);
  });
});

describe("summarizeTasks", () => {
  test("возвращает счётчики и названия в исходном порядке", () => {
    const tasks = [
      { title: "Чай", done: true },
      { title: "Хлеб", done: false },
      { title: "Молоко", done: false },
    ];

    const summary = summarizeTasks(tasks);

    expect(summary).toEqual({ total: 3, active: 2, done: 1, titles: ["Чай", "Хлеб", "Молоко"] });
    expect(summary).toMatchSnapshot();
  });

  test("возвращает нулевые счётчики и пустой список названий", () => {
    const tasks = [];

    const summary = summarizeTasks(tasks);

    expect(summary).toEqual({ total: 0, active: 0, done: 0, titles: [] });
  });
});

describe("loadTasks", () => {
  test("загружает названия одним запросом и создаёт активные задачи по порядку", async () => {
    const api = { fetchTitles: jest.fn().mockResolvedValue(["Чай", "Хлеб"]) };

    const loading = loadTasks(api);

    await expect(loading).resolves.toEqual([
      { title: "Чай", done: false },
      { title: "Хлеб", done: false },
    ]);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("возвращает пустой список, когда запрос не вернул названий", async () => {
    const api = { fetchTitles: jest.fn().mockResolvedValue([]) };

    const loading = loadTasks(api);

    await expect(loading).resolves.toEqual([]);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("пробрасывает исходную ошибку запроса", async () => {
    const error = new Error("Сеть недоступна");
    const api = { fetchTitles: jest.fn().mockRejectedValue(error) };

    const loading = loadTasks(api);

    await expect(loading).rejects.toThrow("Сеть недоступна");
    await expect(loading).rejects.toBe(error);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });
});

describe("scheduleAutosave", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("сохраняет переданный список один раз ровно через заданную задержку", () => {
    const storage = { save: jest.fn() };
    const tasks = Object.freeze([{ title: "Хлеб", done: false }]);

    scheduleAutosave(storage, tasks, 250);

    expect(storage.save).not.toHaveBeenCalled();

    jest.advanceTimersByTime(249);

    expect(storage.save).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);

    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
    expect(storage.save.mock.calls[0][0]).toBe(tasks);

    jest.advanceTimersByTime(250);

    expect(storage.save).toHaveBeenCalledTimes(1);
  });

  test("по умолчанию сохраняет ровно через 1000 мс", () => {
    const storage = { save: jest.fn() };
    const tasks = [];

    scheduleAutosave(storage, tasks);
    jest.advanceTimersByTime(999);

    expect(storage.save).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);

    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
  });

  test("позволяет отменить сохранение через clearTimeout с возвращённым идентификатором", () => {
    const storage = { save: jest.fn() };
    const tasks = [{ title: "Хлеб", done: false }];

    const timerId = scheduleAutosave(storage, tasks, 250);
    clearTimeout(timerId);
    jest.advanceTimersByTime(1000);

    expect(storage.save).not.toHaveBeenCalled();
  });
});

describe("filterActive", () => {
  test("возвращает активные задачи в новом списке в исходном порядке", () => {
    const firstActive = Object.freeze({ title: "Чай", done: false });
    const done = Object.freeze({ title: "Молоко", done: true });
    const secondActive = Object.freeze({ title: "Хлеб", done: false });
    const tasks = Object.freeze([firstActive, done, secondActive]);

    const activeTasks = filterActive(tasks);

    expect(activeTasks).not.toBe(tasks);
    expect(activeTasks).toEqual([firstActive, secondActive]);
    expect(tasks).toEqual([firstActive, done, secondActive]);
  });

  test("возвращает новый пустой список для пустого списка задач", () => {
    const tasks = Object.freeze([]);

    const activeTasks = filterActive(tasks);

    expect(activeTasks).not.toBe(tasks);
    expect(activeTasks).toEqual([]);
  });

  test("возвращает пустой список, когда все задачи выполнены", () => {
    const tasks = Object.freeze([
      Object.freeze({ title: "Чай", done: true }),
      Object.freeze({ title: "Хлеб", done: true }),
    ]);

    const activeTasks = filterActive(tasks);

    expect(activeTasks).toEqual([]);
  });
});

describe("renameTask", () => {
  test("переименовывает все точные совпадения, сохраняя поля и порядок задач", () => {
    const firstMatch = Object.freeze({ title: "Хлеб", done: false, priority: 2 });
    const differentCase = Object.freeze({ title: "хлеб", done: false });
    const secondMatch = Object.freeze({ title: "Хлеб", done: true, priority: 1 });
    const similarTitle = Object.freeze({ title: "Хлеб ржаной", done: true });
    const tasks = Object.freeze([firstMatch, differentCase, secondMatch, similarTitle]);

    const renamedTasks = renameTask(tasks, "Хлеб", "Булочка");

    expect(renamedTasks).not.toBe(tasks);
    expect(renamedTasks).toEqual([
      { title: "Булочка", done: false, priority: 2 },
      differentCase,
      { title: "Булочка", done: true, priority: 1 },
      similarTitle,
    ]);
    expect(renamedTasks[0]).not.toBe(firstMatch);
    expect(renamedTasks[1]).toBe(differentCase);
    expect(renamedTasks[2]).not.toBe(secondMatch);
    expect(renamedTasks[3]).toBe(similarTitle);
    expect(tasks).toEqual([
      { title: "Хлеб", done: false, priority: 2 },
      { title: "хлеб", done: false },
      { title: "Хлеб", done: true, priority: 1 },
      { title: "Хлеб ржаной", done: true },
    ]);
  });

  test("возвращает новый список с исходными объектами, когда совпадений нет", () => {
    const task = Object.freeze({ title: "Хлеб", done: false });
    const tasks = Object.freeze([task]);

    const renamedTasks = renameTask(tasks, "Молоко", "Сыр");

    expect(renamedTasks).not.toBe(tasks);
    expect(renamedTasks).toEqual([task]);
    expect(renamedTasks[0]).toBe(task);
  });

  test("возвращает новый пустой список для пустого списка задач", () => {
    const tasks = Object.freeze([]);

    const renamedTasks = renameTask(tasks, "Хлеб", "Булочка");

    expect(renamedTasks).not.toBe(tasks);
    expect(renamedTasks).toEqual([]);
  });

  test.each([[""], [null], [undefined]])(
    "отклоняет новое название %p при совпадении",
    (newTitle) => {
      const tasks = Object.freeze([Object.freeze({ title: "Хлеб", done: false })]);

      const renameWithInvalidTitle = () => renameTask(tasks, "Хлеб", newTitle);

      expect(renameWithInvalidTitle).toThrow("Название задачи обязательно");
    }
  );
});
