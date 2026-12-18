export default function Avatar({ user, size = 36, className = "" }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={user.name}
        style={style}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <span
      style={style}
      className={`flex items-center justify-center rounded-full bg-indigo-600 font-semibold text-white ${className}`}
    >
      {user?.name?.trim().charAt(0).toUpperCase()}
    </span>
  );
}