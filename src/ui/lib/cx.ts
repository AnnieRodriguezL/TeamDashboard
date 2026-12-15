/** Une clases y descarta las que no aplican: cx("a", activo && "b"). */
export const cx = (...classes: (string | false | null | undefined)[]): string => classes.filter(Boolean).join(" ");
