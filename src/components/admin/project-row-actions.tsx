"use client";

import { ActionButton } from "@/components/admin/action-button";
import { deleteProject, setProjectFlag } from "@/features/projects/actions";

export function ProjectRowActions({
  id,
  title,
  isPublished,
  isFeatured,
}: {
  id: string;
  title: string;
  isPublished: boolean;
  isFeatured: boolean;
}) {
  return (
    <>
      <ActionButton
        action={() => setProjectFlag(id, "is_published", !isPublished)}
      >
        {isPublished ? "Unpublish" : "Publish"}
      </ActionButton>
      <ActionButton
        action={() => setProjectFlag(id, "is_featured", !isFeatured)}
      >
        {isFeatured ? "Unfeature" : "Feature"}
      </ActionButton>
      <ActionButton
        danger
        confirmTitle="Delete project?"
        confirm={`Delete “${title}” and its images? This cannot be undone.`}
        action={() => deleteProject(id)}
      >
        Delete
      </ActionButton>
    </>
  );
}
