import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Heart,
  MoonStar,
  Soup
} from "lucide-react";

import t from "@/i18";

import cat from "../../assets/图片/cat.png";
import dog from "../../assets/图片/dog.png";
import type IAvatarProps from "../../contracts/IAvatarProps";
import PetActor from "./PetActor/PetActor";
import valid from "../config/valid";
import gestures from "./Gestures.module.css";
import styles from "./Photo.module.css";

/**
 * 图片、内置图集和动态素材共用脚底锚点，缺少专属动作时沿用同一角色。
 * @param props 图片配置和动作。
 * @returns 桌面或庭院的图片形象。
 */
export default function Photo(props: IAvatarProps): JSX.Element {
  const {
    kind, parameters, pose, paused, reduced, onError, onReady
  } = props;

  const photo = valid(parameters) ? parameters : undefined;

  const custom = photo?.preset === "custom";

  const walking = photo?.preset === "soft" && pose === "run";

  const specific = custom && pose !== "pet" && pose !== "stretch" ? photo.slots[pose] : undefined;

  const slot = custom ? specific ?? photo.slots.idle : undefined;

  const still = Boolean(paused || reduced);

  const id = slot?.id;

  const [
    loaded,
    setLoaded
  ] = useState<{id: string;
url: string;}>();

  const [
    decoded,
    setDecoded
  ] = useState("");

  const source = custom ? (loaded?.id === id ? loaded?.url : undefined) : (kind === "cat" ? cat : dog);

  useEffect(() => {
    if (!id) {
      return;
    }

    let alive = true;

    let url = "";

    void window.deskHub.pets.avatars.image(id, still).then(bytes => {
      if (!alive) {
        return;
      }

      url = URL.createObjectURL(new Blob([
        new Uint8Array(bytes)
      ], {
        type: "image/webp"
      }));
      setLoaded({
        id,
        url
      });
    }).catch(() => {
      if (alive) {
        onError?.(t("pets:missingImage"));
      }
    });

    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [
    id,
    still,
    onError
  ]);

  useEffect(() => {
    if (walking || photo?.preset === "classic" || decoded === source) {
      onReady?.();
    }
  }, [
    walking,
    photo,
    onReady,
    source,
    decoded
  ]);

  if (walking || photo?.preset === "classic") {
    return (
      <PetActor
        {...props}
        watercolor={walking} />
    );
  }

  return (
    <span
      className={styles.frame}
      data-face={props.facing}
      aria-hidden="true">
      <span
        className={`${styles.motion} ${gestures.subject}`}
        data-pose={still ? "still" : (custom && specific && pose !== "idle" ? "idle" : pose)}>
        <span
          className={styles.crop}
          data-circle={slot?.circle}>
          {source && (
            <img
              src={source}
              alt=""
              draggable={false}
              style={{
                transform: `translate(${slot?.x ?? 0}%,${slot?.y ?? 0}%) scale(${slot?.scale ?? 1})`
              }}
              onLoad={() => {
                setDecoded(source);
              }}
              onError={() => {
                onError?.(t("pets:missingImage"));
              }} />
          )}
        </span>
      </span>

      {props.preview && pose === "pet" && <Heart className={gestures.heart} />}
      {pose === "rest" && !specific && <MoonStar className={styles.moon} />}
      {pose === "feed" && !specific && <Soup className={styles.bowl} />}
    </span>
  );
}
