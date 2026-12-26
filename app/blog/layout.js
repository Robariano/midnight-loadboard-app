import MorePosts from "./MorePosts";

export default function BlogLayout({ children }) {
  return (
    <>
      {children}
      <MorePosts />
    </>
  );
}
