import { useEffect, useRef, useState } from "react";
import { EXERCISE_NAME_MAX, SPORTS, WORKOUT_MINUTES_MAX, knownExercises, sportById } from "../../logic/sports";
import { IconClose, IconPlus } from "../Icons";
import { t } from "../../i18n";

const EMPTY_EXERCISE = { name: "", sets: "3", reps: "10", kg: "" };

// Registra un allenamento: sport, giorno, durata; distanza per corsa, bici, nuoto e camminata;
// esercizi con serie, ripetizioni e chili per la palestra.
function WorkoutDialog({ workouts, today, onSave, onClose }) {
  const dialogRef = useRef(null);
  const [sport, setSport] = useState(workouts[0]?.sport || "palestra");
  const [date, setDate] = useState(today);
  const [minutes, setMinutes] = useState("45");
  const [distance, setDistance] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState([{ ...EMPTY_EXERCISE }]);
  const current = sportById(sport);
  const suggestions = knownExercises(workouts);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function editExercise(index, field, value) {
    setExercises((list) => list.map((exercise, i) => (i === index ? { ...exercise, [field]: value } : exercise)));
  }

  function submit(event) {
    event.preventDefault();
    onSave({ sport, date, minutes, distance, notes, exercises });
  }

  return (
    <dialog ref={dialogRef} className="calm-dialog" aria-labelledby="workout-title" onCancel={onClose}>
      <form className="calm-dialog-form" onSubmit={submit}>
        <header className="calm-dialog-head">
          <h2 id="workout-title">{t("Registra allenamento")}</h2>
          <button type="button" className="calm-icon" onClick={onClose} aria-label={t("Chiudi")}>
            <IconClose />
          </button>
        </header>

        <fieldset className="sport-picker">
          <legend>{t("Sport")}</legend>
          {SPORTS.map((item) => (
            <button key={item.id} type="button" className="calm-chip" aria-pressed={sport === item.id} onClick={() => setSport(item.id)}>
              {t(item.label)}
            </button>
          ))}
        </fieldset>

        <div className="calm-dialog-row">
          <label className="calm-label">
            {t("Giorno")}
            <input type="date" className="calm-field" value={date} max={today} onChange={(event) => setDate(event.target.value)} required />
          </label>
          <label className="calm-label">
            {t("Durata in minuti")}
            <input
              type="number"
              className="calm-field"
              min="1"
              max={WORKOUT_MINUTES_MAX}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              required
            />
          </label>
          {current?.unit && (
            <label className="calm-label">
              {current.unit === "m" ? t("Distanza in metri") : t("Distanza in km")}
              <input
                type="number"
                className="calm-field"
                min="0"
                step={current.unit === "m" ? "25" : "0.01"}
                value={distance}
                onChange={(event) => setDistance(event.target.value)}
                placeholder={t("facoltativa")}
              />
            </label>
          )}
        </div>

        {current?.gym && (
          <fieldset className="exercises">
            <legend>{t("Esercizi")}</legend>
            <datalist id="exercise-names">
              {suggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <div className="exercise exercise--head" aria-hidden="true">
              <span>{t("Esercizio")}</span>
              <span>{t("Serie")}</span>
              <span>{t("Ripetizioni")}</span>
              <span>{t("Kg")}</span>
              <span />
            </div>
            {exercises.map((exercise, index) => (
              <div key={index} className="exercise">
                <input
                  className="calm-field"
                  list="exercise-names"
                  maxLength={EXERCISE_NAME_MAX}
                  value={exercise.name}
                  onChange={(event) => editExercise(index, "name", event.target.value)}
                  placeholder={t("es. Panca piana")}
                  aria-label={t("Esercizio {n}", { n: index + 1 })}
                />
                <input type="number" className="calm-field num" min="1" max="50" value={exercise.sets} onChange={(event) => editExercise(index, "sets", event.target.value)} aria-label={t("Serie")} />
                <input type="number" className="calm-field num" min="1" max="500" value={exercise.reps} onChange={(event) => editExercise(index, "reps", event.target.value)} aria-label={t("Ripetizioni")} />
                <input type="number" className="calm-field num" min="0" max="1000" step="0.5" value={exercise.kg} onChange={(event) => editExercise(index, "kg", event.target.value)} placeholder="0" aria-label={t("Kg")} />
                <button
                  type="button"
                  className="calm-icon"
                  disabled={exercises.length === 1}
                  onClick={() => setExercises((list) => list.filter((_, i) => i !== index))}
                  aria-label={t("Togli l'esercizio {n}", { n: index + 1 })}
                >
                  <IconClose />
                </button>
              </div>
            ))}
            <button type="button" className="calm-text" onClick={() => setExercises((list) => [...list, { ...EMPTY_EXERCISE }])}>
              <IconPlus />
              {t("Aggiungi esercizio")}
            </button>
          </fieldset>
        )}

        <label className="calm-label">
          {t("Note")}
          <textarea className="calm-field" rows={2} maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t("Come è andata, facoltativo")} />
        </label>

        <footer className="calm-dialog-foot">
          <button type="button" className="calm-button" onClick={onClose}>
            {t("Annulla")}
          </button>
          <button type="submit" className="calm-button calm-button--primary">
            {t("Salva allenamento")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export default WorkoutDialog;
