"use client";

import Image from "next/image";
import { type ChangeEvent, type SubmitEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase-client";

interface Task {
  id: number;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
  image_url: string | null;
}

export function TaskManager({
  session,
  onOpenImage,
}: {
  session: Session;
  onOpenImage: (src: string, title: string) => void;
}) {
  const [newTask, setNewTask] = useState({ title: "", description: "" });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [signedImageUrls, setSignedImageUrls] = useState<
    Record<number, string>
  >({});
  const [imgFile, setImgFile] = useState<File | null>(null);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;

    const fetchTasks = async () => {
      const { data, error } = await client
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error reading task:", error.message);
        return;
      }

      setTasks(data as Task[]);
    };

    void fetchTasks();
  }, []);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    const channel = client.channel("tasks-channel");

    channel
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tasks" },
        (payload) => {
          const insertedTask = payload.new as Task;
          setTasks((current) =>
            current.some((task) => task.id === insertedTask.id)
              ? current
              : [insertedTask, ...current],
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tasks" },
        (payload) => {
          const updatedTask = payload.new as Task;
          setTasks((current) =>
            current.map((task) =>
              task.id === updatedTask.id ? updatedTask : task,
            ),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "tasks" },
        (payload) => {
          const deletedTask = payload.old as Task;
          setTasks((current) =>
            current.filter((task) => task.id !== deletedTask.id),
          );
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    const tasksWithImages = tasks.filter((task) => task.image_url);

    if (tasksWithImages.length === 0) {
      setSignedImageUrls({});
      return;
    }

    let cancelled = false;

    const createSignedUrls = async () => {
      const signedEntries = await Promise.all(
        tasksWithImages.map(async (task) => {
          const filePath = getStoragePath(task.image_url);

          if (!filePath) {
            return null;
          }

          const { data, error } = await client.storage
            .from("tasks-images")
            .createSignedUrl(filePath, 60 * 60);

          if (error) {
            console.error("Error creating signed image URL:", error.message);
            return null;
          }

          return [task.id, data.signedUrl] as const;
        }),
      );

      if (cancelled) {
        return;
      }

      setSignedImageUrls(
        Object.fromEntries(
          signedEntries.filter(
            (entry): entry is readonly [number, string] => entry !== null,
          ),
        ),
      );
    };

    void createSignedUrls();

    return () => {
      cancelled = true;
    };
  }, [tasks]);

  const uploadImage = async (file: File) => {
    if (!supabase) {
      return null;
    }

    const safeFileName = file.name
      .normalize("NFKD")
      .replace(/[^\x00-\x7F]/g, "")
      .replace(/[^a-zA-Z0-9.-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
    const filePath = `${session.user.id}/${Date.now()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from(process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET ?? "")
      .upload(filePath, file);

    if (error) {
      console.error("Error uploading image:", error.message);
      return null;
    }

    return filePath;
  };

  const handleCreateTask = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!supabase) {
      return;
    }

    const client = supabase;
    let imageUrl: string | null = null;
    if (imgFile) {
      imageUrl = await uploadImage(imgFile);
    }

    const { data, error } = await client
      .from("tasks")
      .insert({
        ...newTask,
        user_id: session.user.id,
        image_url: imageUrl,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Error adding task:", error.message);
      return;
    }

    setTasks((current) =>
      current.some((task) => task.id === data.id)
        ? current
        : [data as Task, ...current],
    );
    setNewTask({ title: "", description: "" });
    setImgFile(null);
  };

  const handleDeleteTask = async (id: number) => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    const { error } = await client.from("tasks").delete().eq("id", id);

    if (error) {
      console.error("Error deleting task:", error.message);
      return;
    }

    setTasks((current) => current.filter((task) => task.id !== id));
    setDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const handleUpdateTask = async (id: number) => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    const description = drafts[id];

    if (description === undefined) {
      return;
    }

    const { data, error } = await client
      .from("tasks")
      .update({ description })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("Error updating task:", error.message);
      return;
    }

    setTasks((current) =>
      current.map((task) => (task.id === id ? (data as Task) : task)),
    );
    setDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) {
      setImgFile(event.target.files[0]);
    }
  };

  const getStoragePath = (imageValue: string | null) => {
    if (!imageValue) {
      return null;
    }

    if (!imageValue.startsWith("http")) {
      return imageValue;
    }

    try {
      const url = new URL(imageValue);
      const publicPrefix = "/storage/v1/object/public/tasks-images/";
      const signedPrefix = "/storage/v1/object/sign/tasks-images/";

      if (url.pathname.includes(publicPrefix)) {
        return decodeURIComponent(url.pathname.split(publicPrefix)[1] ?? "");
      }

      if (url.pathname.includes(signedPrefix)) {
        return decodeURIComponent(url.pathname.split(signedPrefix)[1] ?? "");
      }
    } catch {
      return null;
    }

    return null;
  };

  const formatTimestamp = (value: string) =>
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  return (
    <div className="space-y-8">
      <form
        className="rounded-[24px] border border-white/10 bg-white/5 p-5"
        onSubmit={handleCreateTask}
      >
        <div className="grid gap-4">
          <input
            className="rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 outline-none transition focus:border-cyan-400"
            onChange={(event) =>
              setNewTask((current) => ({
                ...current,
                title: event.target.value,
              }))
            }
            placeholder="Task title"
            type="text"
            value={newTask.title}
          />
          <textarea
            className="min-h-28 rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 outline-none transition focus:border-cyan-400"
            onChange={(event) =>
              setNewTask((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            placeholder="Task description"
            value={newTask.description}
          />
          <input
            className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-100"
            onChange={handleFileChange}
            type="file"
            accept="image/*"
          />
          <button
            className="w-full rounded-2xl bg-cyan-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-cyan-300"
            type="submit"
          >
            Add Task
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {tasks.map((task) => (
          <article
            className="rounded-[24px] border border-white/10 bg-slate-950/70 p-5"
            key={task.id}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-slate-100">
                  {task.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {task.description}
                </p>
                <p className="mt-3 text-xs uppercase tracking-[0.2em] text-slate-500">
                  Created {formatTimestamp(task.created_at)}
                </p>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-cyan-300/80">
                  Updated {formatTimestamp(task.updated_at)}
                </p>
              </div>

              {signedImageUrls[task.id] ? (
                <button
                  className="relative h-24 w-24 overflow-hidden rounded-2xl border border-white/10 transition hover:border-cyan-300/60"
                  onClick={() =>
                    onOpenImage(signedImageUrls[task.id], task.title)
                  }
                  type="button"
                >
                  <Image
                    alt={task.title}
                    className="object-cover"
                    fill
                    sizes="96px"
                    src={signedImageUrls[task.id]}
                  />
                </button>
              ) : null}
            </div>

            <div className="mt-5 grid gap-3">
              <textarea
                className="min-h-24 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-cyan-400"
                onChange={(event) =>
                  setDrafts((current) => ({
                    ...current,
                    [task.id]: event.target.value,
                  }))
                }
                placeholder="Updated description..."
                value={drafts[task.id] ?? ""}
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  className="rounded-2xl bg-cyan-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-cyan-300"
                  onClick={() => void handleUpdateTask(task.id)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="rounded-2xl bg-rose-500 px-4 py-3 font-medium text-white transition hover:bg-rose-400"
                  onClick={() => void handleDeleteTask(task.id)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
