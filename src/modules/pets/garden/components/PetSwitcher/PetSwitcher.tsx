/** 庭院中当前宠物的头像、图鉴选择和领养入口。 */
import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronDown,
  ChevronLeft,
  X
} from "lucide-react";

import t from "../../../i18";
import kinds from "../../../species/kinds";
import type {
  IPetHome,
  TPetKind
} from "../../../types";
import {
  adoptedPets,
  getGrowth
} from "../../../domain";
import AvatarHost from "../../../renderer/components/AvatarHost";
import PetList from "./PetList";
import MeetPet from "./MeetPet";
import styles from "./PetSwitcher.module.css";

interface ISwitcher {
  home: IPetHome;
  kind: TPetKind;
  open: boolean;
  setOpen: (open: boolean) => void;
  busy: boolean;
  error: string;
  select: (kind: TPetKind) => void;
  adopt: (kind: TPetKind) => Promise<boolean>;
}

/**
 * 用静态形象浏览全部物种，未领养的宠物可以先试播动作再加入庭院。
 * @param props 当前宠物、家庭快照和领养操作。
 * @returns 当前头像按钮与可键盘操作的图鉴对话框。
 */
export default function PetSwitcher(props: ISwitcher): JSX.Element {
  const {
    home, kind, open, setOpen, busy, select, adopt, error
  } = props;

  const dialogRef = useRef<HTMLDialogElement>(null);

  const [
    meet,
    setMeet
  ] = useState<TPetKind>();

  const lastRef = useRef<TPetKind>(kind);

  const current = home[kind];

  const count = adoptedPets(home).length;

  const choose = (id: TPetKind): void => {
    select(id);
    dialogRef.current?.close();
  };

  useEffect(() => {
    if (open) {
      const dialog = dialogRef.current;

      dialog?.showModal();
      const target = meet ? "header button" : `button[data-kind="${lastRef.current}"]`;

      dialog?.querySelector<HTMLButtonElement>(target)?.focus();
    } else {
      dialogRef.current?.close();
    }
  }, [
    meet,
    open
  ]);

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-label={t("pets:chooseCurrent", {
          name: current?.name ?? t(`pets:${kind}`)
        })}
        onClick={() => {
          lastRef.current = kind;
          setOpen(true);
        }}>
        <AvatarHost
          image="avatar"
          kind={kind}
          selection={current?.avatar}
          stage={current ? getGrowth(current, home.usage).stage : 0}
          scene="garden"
          pose="idle" />

        <span>
          {t("pets:choosePet")}
        </span>

        <ChevronDown size={16} />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={t("pets:catalog")}
        onCancel={event => {
          if (!(busy || meet)) {
            return;
          }

          event.preventDefault();

          if (!busy) {
            setMeet(undefined);
          }
        }}
        onClose={() => {
          setOpen(false);
          setMeet(undefined);
        }}>
        <header>
          {meet && (
            <button
              type="button"
              disabled={busy}
              aria-label={t("pets:backToCatalog")}
              onClick={() => {
                setMeet(undefined);
              }}>
              <ChevronLeft size={20} />
            </button>
          )}

          <h2>
            {t(meet ? "pets:meet" : "pets:catalog")}
          </h2>

          {!meet && (
            <span>
              {t("pets:adoptedCount", {
                amount: count,
                total: kinds.length
              })}
            </span>
          )}

          <button
            type="button"
            aria-label={t("pets:closeCatalog")}
            disabled={busy}
            onClick={() => {
              dialogRef.current?.close();
            }}>
            <X size={19} />
          </button>
        </header>

        {open && (meet ? (
          <MeetPet
            kind={meet}
            busy={busy}
            error={error}
            confirm={async () => {
              if (await adopt(meet)) {
                choose(meet);
              }
            }} />
        ) : (
          <PetList
            home={home}
            kind={kind}
            busy={busy}
            choose={choose}
            meet={id => {
              lastRef.current = id;
              setMeet(id);
            }} />
        ))}
      </dialog>
    </>
  );
}
