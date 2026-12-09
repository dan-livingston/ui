/* Option data shared by the stories of every component that lists options. */

export const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'apricot', label: 'Apricot' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'blueberry', label: 'Blueberry' },
	{ value: 'cherry', label: 'Cherry' },
	{ value: 'grape', label: 'Grape' },
	{ value: 'mango', label: 'Mango' }
];

export const arabicFruits = [
	{ value: 'apple', label: 'تفاح' },
	{ value: 'apricot', label: 'مشمش' },
	{ value: 'banana', label: 'موز' },
	{ value: 'blueberry', label: 'توت أزرق' },
	{ value: 'cherry', label: 'كرز' },
	{ value: 'grape', label: 'عنب' },
	{ value: 'mango', label: 'مانجو' }
];

/** Every time zone the browser knows, for a list long enough to stress scrolling. */
export const timeZones = Intl.supportedValuesOf('timeZone').map((zone) => ({
	value: zone,
	label: zone.replaceAll('_', ' ')
}));

/** Where each fruit comes from, for stories that render more than the label. */
export const origins: Record<string, string> = {
	apple: 'Central Asia',
	apricot: 'Armenia',
	banana: 'Southeast Asia',
	blueberry: 'North America',
	cherry: 'Anatolia',
	grape: 'Near East',
	mango: 'South Asia'
};
