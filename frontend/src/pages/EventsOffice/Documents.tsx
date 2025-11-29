import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Skeleton from '@mui/material/Skeleton';
import Alert from '@mui/material/Alert';
import Fade from '@mui/material/Fade';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import DownloadIcon from '@mui/icons-material/Download';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import DescriptionIcon from '@mui/icons-material/Description';
import SearchIcon from '@mui/icons-material/Search';
import PageContainer from './components/PageContainer';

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

// (single DocFile type above)

export default function Documents() {
	const [files, setFiles] = useState<DocFile[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const [downloading, setDownloading] = useState<string | null>(null);
	const [search, setSearch] = useState<string>('');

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
			const url = `${API_BASE}/api/documents/${encodeURIComponent(name)}?inline=1`;
			const res = await fetch(url, {
				headers: token ? { Authorization: `Bearer ${token}` } : undefined,
			});
			if (!res.ok) throw new Error('Failed to open document');
			const blob = await res.blob();
			const objectUrl = URL.createObjectURL(blob);
			window.open(objectUrl, '_blank');
			setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
		} finally {
			setDownloading(null);
		}
	}

	async function handleDownload(name: string) {
		try {
			setDownloading(name);
			const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
			const url = `${API_BASE}/api/documents/${encodeURIComponent(name)}`;
			const res = await fetch(url, {
				headers: token ? { Authorization: `Bearer ${token}` } : undefined,
			});
			if (!res.ok) throw new Error('Failed to download document');
			const blob = await res.blob();
			const objectUrl = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = objectUrl;
			a.download = name;
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
		} finally {
			setDownloading(null);
		}
	}

	const filteredFiles = useMemo<DocFile[]>(() => {
		const q = search.trim().toLowerCase();
		if (!q) return files;
		return files.filter((f) => f.name.toLowerCase().includes(q));
	}, [files, search]);

	return (
		<PageContainer
			title="Documents"
			breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Documents' }]}
		>
			<Box sx={{ maxWidth: 1000, mx: 'auto' }}>
				<Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
					<DescriptionIcon color="primary" />
					<Typography variant="h5" sx={{ fontWeight: 700 }}>
						Uploaded Documents
					</Typography>
				</Stack>

				{error && (
					<Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
				)}

				<Card sx={{ backdropFilter: 'blur(10px)' }}>
					<CardContent>
						<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
							<TextField
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Search by file name…"
								fullWidth
								variant="outlined"
								size="small"
								InputProps={{
									startAdornment: (
										<InputAdornment position="start">
											<SearchIcon fontSize="small" />
										</InputAdornment>
									),
								}}
							/>
						</Stack>

						{loading ? (
							<Stack spacing={1}>
								{[...Array(5)].map((_, i) => (
									<Skeleton key={i} variant="rounded" height={56} animation="wave" />
								))}
							</Stack>
						) : (
							<Fade in={!loading} timeout={300}>
								<TableContainer component={Paper} elevation={0}>
									<Table size="small" aria-label="documents table">
										<TableHead>
											<TableRow>
												<TableCell>Name</TableCell>
												<TableCell>Size</TableCell>
												<TableCell>Modified</TableCell>
												<TableCell align="right">Actions</TableCell>
											</TableRow>
										</TableHead>
										<TableBody>
											{filteredFiles.length === 0 ? (
												<TableRow>
													<TableCell colSpan={4}>
														<Typography color="text.secondary">No documents found.</Typography>
													</TableCell>
												</TableRow>
											) : (
												filteredFiles.map((f) => (
													<TableRow key={f.name} hover>
														<TableCell sx={{ wordBreak: 'break-all' }}>{f.name}</TableCell>
														<TableCell>{formatBytes(f.size)}</TableCell>
														<TableCell>{new Date(f.modifiedAt).toLocaleString()}</TableCell>
														<TableCell align="right">
															<Stack direction="row" spacing={1} justifyContent="flex-end">
																<Tooltip title={downloading === f.name ? 'Opening…' : 'Open'}>
																	<span>
																		<IconButton 
																			size="small" 
																			color="default" 
																			onClick={() => handleView(f.name)}
																			disabled={downloading === f.name}
																		>
																			<OpenInNewIcon fontSize="small" />
																		</IconButton>
																	</span>
																</Tooltip>
																<Tooltip title={downloading === f.name ? 'Downloading…' : 'Download'}>
																	<span>
																		<IconButton 
																			size="small" 
																			color="primary" 
																			onClick={() => handleDownload(f.name)}
																			disabled={downloading === f.name}
																		>
																			<DownloadIcon fontSize="small" />
																		</IconButton>
																	</span>
																</Tooltip>
															</Stack>
														</TableCell>
													</TableRow>
												))
											)}
										</TableBody>
									</Table>
								</TableContainer>
							</Fade>
						)}
					</CardContent>
				</Card>
			</Box>
		</PageContainer>
	);
}

