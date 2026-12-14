import Modal from "./Modal";

// Same dialog on desktop, bottom-aligned on mobile; no duplicate business logic.
export default function BottomSheet(props) {
  return <Modal {...props} mobileSheet />;
}
