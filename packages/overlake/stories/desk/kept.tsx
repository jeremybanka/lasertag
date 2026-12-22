import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { FormCheck } from "../../src/desk/FormCheck.tsx"
import { FormChoice } from "../../src/desk/FormChoice.tsx"
import { FormDate } from "../../src/desk/FormDate.tsx"
import { FormField } from "../../src/desk/FormField.tsx"
import { FormNumber } from "../../src/desk/FormNumber.tsx"
import { FormPicker } from "../../src/desk/FormPicker.tsx"
import { FormSlider } from "../../src/desk/FormSlider.tsx"
import { FormSwitch } from "../../src/desk/FormSwitch.tsx"
import { formFlagAtoms, formNumberAtoms, formTextAtoms } from "./form-state.ts"

/*
 * The desk's form controls, each kept by its name in the stories' own states.
 * An application has states of its own to keep them in, and does the same.
 */

export function KeptField(props: {
	name: string
	label: string
	placeholder?: string
	disabled?: boolean
	invalid?: boolean
}): SpaElement {
	const getText = useGetter(formTextAtoms, props.name)
	const setText = useSetter(formTextAtoms, props.name)
	return (
		<FormField
			name={props.name}
			label={props.label}
			placeholder={props.placeholder}
			disabled={props.disabled}
			invalid={props.invalid}
			value={getText()}
			onChange={setText}
		/>
	)
}

export function KeptCheck(props: {
	name: string
	disabled?: boolean
	children?: Children
}): SpaElement {
	const isOn = useGetter(formFlagAtoms, props.name)
	const setOn = useSetter(formFlagAtoms, props.name)
	return (
		<FormCheck
			name={props.name}
			disabled={props.disabled}
			value={isOn()}
			onChange={setOn}
		>
			{props.children}
		</FormCheck>
	)
}

export function KeptSwitch(props: {
	name: string
	label: string
	disabled?: boolean
}): SpaElement {
	const isOn = useGetter(formFlagAtoms, props.name)
	const setOn = useSetter(formFlagAtoms, props.name)
	return (
		<FormSwitch
			name={props.name}
			label={props.label}
			disabled={props.disabled}
			value={isOn()}
			onChange={setOn}
		/>
	)
}

export function KeptChoice(props: {
	name: string
	label: string
	options: readonly string[]
}): SpaElement {
	const getChoice = useGetter(formTextAtoms, props.name)
	const setChoice = useSetter(formTextAtoms, props.name)
	return (
		<FormChoice
			label={props.label}
			options={props.options}
			value={getChoice()}
			onChange={setChoice}
		/>
	)
}

export function KeptPicker(props: {
	name: string
	label: string
	items: readonly string[]
}): SpaElement {
	const getItem = useGetter(formTextAtoms, props.name)
	const setItem = useSetter(formTextAtoms, props.name)
	return (
		<FormPicker
			name={props.name}
			label={props.label}
			items={props.items}
			value={getItem()}
			onChange={setItem}
		/>
	)
}

export function KeptDate(props: { name: string; label: string }): SpaElement {
	const getDate = useGetter(formTextAtoms, props.name)
	const setDate = useSetter(formTextAtoms, props.name)
	return <FormDate label={props.label} value={getDate()} onChange={setDate} />
}

export function KeptNumber(props: {
	name: string
	label: string
	min: number
	max: number
	step?: number
	unit?: string
	slides?: boolean
}): SpaElement {
	const getNumber = useGetter(formNumberAtoms, props.name)
	const setNumber = useSetter(formNumberAtoms, props.name)
	return props.slides ? (
		<FormSlider
			name={props.name}
			label={props.label}
			min={props.min}
			max={props.max}
			value={getNumber()}
			onChange={setNumber}
		/>
	) : (
		<FormNumber
			name={props.name}
			label={props.label}
			min={props.min}
			max={props.max}
			step={props.step ?? 1}
			unit={props.unit}
			value={getNumber()}
			onChange={setNumber}
		/>
	)
}
