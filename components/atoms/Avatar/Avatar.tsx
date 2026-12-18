import { getAvatarStyles, getInitials, type AvatarShape, type AvatarSize } from "./avatar.hooks";

type AvatarProps = {
  name: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  className?: string;
};

export function Avatar({ name, size = "md", shape = "circle", className }: AvatarProps) {
  const classes = [getAvatarStyles(name, size, shape), className].filter(Boolean).join(" ");
  return (
    <span className={classes} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
