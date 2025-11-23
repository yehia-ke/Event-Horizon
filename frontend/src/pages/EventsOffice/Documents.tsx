import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';

type DocFile = {
	name: string;
	size: number;
	modifiedAt: string | Date;
};

function formatBytes(bytes: number) {
	if (bytes === 0) return '0 B';
	const k = 1024;
	const sizes = ['B','KB','MB','GB','TB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export default function Documents() {
	const [files, setFiles] = useState<DocFile[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [downloading, setDownloading] = useState<string | null>(null);

	const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:4000';

	useEffect(() => {
		(async () => {
			try {
				const res = await api<{ files: DocFile[] }>(`/api/documents`);
				const list = (res.files || []).map(f => ({ ...f, modifiedAt: new Date(f.modifiedAt) }));
				setFiles(list.sort((a,b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime()));
			} catch (e: any) {
				setError(e?.message || 'Failed to load documents');
			} finally {
				setLoading(false);
			}
		})();
	}, []);

	async function handleView(name: string) {
		try {
			setDownloading(name);
			const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
			const res = await fetch(`${API_BASE}/api/documents/${encodeURIComponent(name)}?inline=1`, {
				method: 'GET',
				headers: {
					...(token ? { 'Authorization': `Bearer ${token}` } : {}),
				},
			});
			if (!res.ok) {
				const msg = await res.text();
				throw new Error(msg || res.statusText);
			}
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			window.open(url, '_blank', 'noopener');
			// Revoke later to allow the new tab to load
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (e: any) {
			alert(e?.message || 'Failed to open file');
		} finally {
			setDownloading(null);
		}
	}

	async function handleDownload(name: string) {
		try {
			setDownloading(name);
			const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
			const res = await fetch(`${API_BASE}/api/documents/${encodeURIComponent(name)}`, {
				method: 'GET',
				headers: {
					...(token ? { 'Authorization': `Bearer ${token}` } : {}),
				},
			});
			if (!res.ok) {
				const msg = await res.text();
				throw new Error(msg || res.statusText);
			}
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = name;
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(url), 10_000);
		} catch (e: any) {
			alert(e?.message || 'Failed to download file');
		} finally {
			setDownloading(null);
		}
	}

	return (
		<div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
			<div className="max-w-5xl mx-auto">
				<h1 className="text-3xl font-bold text-[#a78bfa] mb-6">Uploaded Documents</h1>
				{loading && <div className="text-gray-300">Loading…</div>}
				{error && <div className="text-red-400">{error}</div>}
				{!loading && !error && (
					<div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
						<table className="w-full text-left border-collapse">
							<thead>
								<tr className="text-gray-300">
									<th className="py-2 border-b border-[#271E37]">Name</th>
									<th className="py-2 border-b border-[#271E37]">Size</th>
									<th className="py-2 border-b border-[#271E37]">Modified</th>
									<th className="py-2 border-b border-[#271E37]">Actions</th>
								</tr>
							</thead>
							<tbody>
								{files.length === 0 && (
									<tr><td colSpan={4} className="py-4 text-gray-400">No documents found.</td></tr>
								)}
								{files.map((f) => (
									<tr key={f.name} className="text-gray-200">
										<td className="py-2 border-b border-[#271E37] break-all">{f.name}</td>
										<td className="py-2 border-b border-[#271E37]">{formatBytes(f.size)}</td>
										<td className="py-2 border-b border-[#271E37]">{new Date(f.modifiedAt).toLocaleString()}</td>
										<td className="py-2 border-b border-[#271E37] space-x-2">
												<button
													className="px-3 py-1 rounded bg-[#271E37] text-white disabled:opacity-60"
													onClick={() => handleView(f.name)}
													disabled={downloading === f.name}
												>
													{downloading === f.name ? 'Opening…' : 'View'}
												</button>
												<button
													className="px-3 py-1 rounded bg-[#7c3aed] text-white disabled:opacity-60"
													onClick={() => handleDownload(f.name)}
													disabled={downloading === f.name}
												>
													{downloading === f.name ? 'Downloading…' : 'Download'}
												</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}

